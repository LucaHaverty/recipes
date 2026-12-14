//! The one password that protects the app, for when it is not only on a home network.
use std::{
    fmt::Write,
    sync::Arc,
    time::{Duration, Instant},
};

use anyhow::{anyhow, ensure};
use argon2::{
    Argon2,
    password_hash::{PasswordHasher, PasswordVerifier, phc::PasswordHash},
};
use sha2::{Digest, Sha256};
use tokio::sync::Mutex;

use super::error::{ApiError, ApiResult};

const SHORTEST: usize = 10;
/// Wrong passwords allowed within `WINDOW`, from everyone together. An address can be faked, so
/// counting per address would not slow down somebody who is guessing.
const MAX_WRONG: usize = 10;
const WINDOW: Duration = Duration::from_mins(15);

struct Inner {
    password_hash: String,
    /// When wrong passwords were tried. Locked while one is checked, so checks happen one by one.
    wrong: Mutex<Vec<Instant>>,
}

/// Without a password everyone who can reach the app can use it.
#[derive(Clone, Default)]
pub struct Login(Option<Arc<Inner>>);

/// Turns a password into what `PASSWORD_HASH` should be.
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

impl Login {
    /// Refuses a hash it cannot read, as starting without a password would be worse.
    pub fn new(password_hash: Option<String>) -> anyhow::Result<Self> {
        let Some(password_hash) = password_hash.filter(|hash| !hash.trim().is_empty()) else {
            return Ok(Self(None));
        };
        PasswordHash::new(&password_hash)
            .map_err(|e| anyhow!("PASSWORD_HASH is not one made by hash-password: {e}"))?;
        Ok(Self(Some(Arc::new(Inner {
            password_hash,
            wrong: Mutex::default(),
        }))))
    }

    pub fn is_needed(&self) -> bool {
        self.0.is_some()
    }

    /// Checks a password, and returns a new token for this browser to keep.
    pub async fn log_in(&self, password: String) -> ApiResult<String> {
        let inner = self.0.as_ref().ok_or(ApiError::NotFound)?;
        let mut wrong = inner.wrong.lock().await;
        wrong.retain(|at| at.elapsed() < WINDOW);
        if wrong.len() >= MAX_WRONG {
            return Err(ApiError::Invalid(
                "Too many wrong passwords. Try again in 15 minutes.".into(),
            ));
        }
        let hash = inner.password_hash.clone();
        let right = tokio::task::spawn_blocking(move || {
            PasswordHash::new(&hash).is_ok_and(|hash| {
                Argon2::default()
                    .verify_password(password.as_bytes(), &hash)
                    .is_ok()
            })
        });
        if !right.await.map_err(anyhow::Error::from)? {
            wrong.push(Instant::now());
            return Err(ApiError::Invalid("That is not the password".into()));
        }
        let mut token = [0; 32];
        getrandom::fill(&mut token).map_err(|e| anyhow!("{e}"))?;
        Ok(hex(&token))
    }

    /// What is stored for a token. Includes the password, so changing that logs everyone out.
    pub fn token_hash(&self, token: &str) -> String {
        let password_hash = self.0.as_ref().map_or("", |inner| &inner.password_hash);
        hex(&Sha256::digest(format!("{password_hash}{token}")))
    }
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
    fn an_unreadable_hash_never_means_no_password() {
        assert!(Login::new(Some("hunter2".into())).is_err());
        assert!(!Login::new(None).unwrap().is_needed());
        assert!(!Login::new(Some(" ".into())).unwrap().is_needed());
        let hash = hash_password("long enough").unwrap();
        assert!(Login::new(Some(hash)).unwrap().is_needed());
        assert!(hash_password("short").is_err());
    }
}
