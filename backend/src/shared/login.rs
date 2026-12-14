//! Checking passwords, and the tokens browsers get for a right one.
use std::{
    fmt::Write,
    sync::{Arc, LazyLock},
    time::{Duration, Instant},
};

use anyhow::{anyhow, ensure};
use argon2::{
    Argon2,
    password_hash::{PasswordHasher, PasswordVerifier, phc::PasswordHash},
};
use sha2::{Digest, Sha256};
use sqlx::PgPool;
use tokio::sync::Mutex;

use super::error::{ApiError, ApiResult};
use crate::db::accounts::{self, Account};

const SHORTEST: usize = 8;
/// Wrong passwords allowed within `WINDOW`, from everyone together. An address can be faked, so
/// counting per address would not slow down somebody who is guessing.
const MAX_WRONG: usize = 10;
const WINDOW: Duration = Duration::from_mins(15);

/// Checked for names that do not exist, so those take as long to refuse as a wrong password.
static NOBODY: LazyLock<String> =
    LazyLock::new(|| hash_password("no account has this password").unwrap_or_default());

/// When wrong passwords were tried. Locked while one is checked, so checks happen one by one.
#[derive(Clone, Default)]
pub struct Login(Arc<Mutex<Vec<Instant>>>);

pub fn hash_password(password: &str) -> anyhow::Result<String> {
    ensure!(
        password.chars().count() >= SHORTEST,
        "Use at least {SHORTEST} characters"
    );
    let hash = Argon2::default()
        .hash_password(password.as_bytes())
        .map_err(|e| anyhow!("{e}"))?;
    Ok(hash.to_string())
}

/// False for a hash it cannot read.
fn is_right(password: &str, hash: &str) -> bool {
    PasswordHash::new(hash).is_ok_and(|hash| {
        Argon2::default()
            .verify_password(password.as_bytes(), &hash)
            .is_ok()
    })
}

impl Login {
    pub async fn check(
        &self,
        pool: &PgPool,
        username: &str,
        password: String,
    ) -> ApiResult<Account> {
        let mut wrong = self.0.lock().await;
        wrong.retain(|at| at.elapsed() < WINDOW);
        if wrong.len() >= MAX_WRONG {
            return Err(ApiError::Invalid(
                "Too many wrong passwords. Try again in 15 minutes.".into(),
            ));
        }
        let (account, hash) = accounts::find(pool, username.trim()).await?.unzip();
        let right = tokio::task::spawn_blocking(move || {
            is_right(&password, hash.as_deref().unwrap_or(&NOBODY))
        });
        if right.await.map_err(anyhow::Error::from)?
            && let Some(account) = account
        {
            return Ok(account);
        }
        wrong.push(Instant::now());
        Err(ApiError::Invalid(
            "That username and password do not match".into(),
        ))
    }
}

/// For a browser to keep.
pub fn new_token() -> anyhow::Result<String> {
    let mut token = [0; 32];
    getrandom::fill(&mut token).map_err(|e| anyhow!("{e}"))?;
    Ok(hex(&token))
}

/// What is stored for a token, so that reading the database does not let anybody in.
pub fn token_hash(token: &str) -> String {
    hex(&Sha256::digest(token))
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().fold(String::new(), |mut text, byte| {
        let _ = write!(text, "{byte:02x}");
        text
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_right_password_matches_and_an_unreadable_hash_matches_nothing() {
        let hash = hash_password("long enough").unwrap();
        assert!(is_right("long enough", &hash));
        assert!(!is_right("long enougH", &hash));
        assert!(!is_right("", ""));
        assert!(!is_right("hunter2", "hunter2"));
        assert!(hash_password("short").is_err());
    }
}
