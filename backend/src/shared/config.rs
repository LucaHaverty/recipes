use std::{env, path::PathBuf};

use anyhow::Context;

pub struct Config {
    pub database_url: String,
    pub listen_addr: String,
    pub static_dir: PathBuf,
    /// Where photos are kept.
    pub images_dir: PathBuf,
    /// Where daily backups go. There are none without it.
    pub backup_dir: Option<PathBuf>,
    /// Asks for a password when set. Made by `recipe-manager hash-password`.
    pub password_hash: Option<String>,
}

impl Config {
    pub fn from_env() -> anyhow::Result<Self> {
        Ok(Self {
            database_url: env::var("DATABASE_URL").context("DATABASE_URL is not set")?,
            listen_addr: env::var("LISTEN_ADDR").unwrap_or_else(|_| "127.0.0.1:3000".into()),
            static_dir: env::var("STATIC_DIR")
                .unwrap_or_else(|_| "../frontend/dist".into())
                .into(),
            images_dir: env::var("IMAGES_DIR")
                .unwrap_or_else(|_| "../data/dev-images".into())
                .into(),
            backup_dir: env::var("BACKUP_DIR").ok().map(Into::into),
            password_hash: env::var("PASSWORD_HASH").ok(),
        })
    }
}
