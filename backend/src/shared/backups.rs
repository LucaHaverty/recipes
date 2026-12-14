//! Copies of everything the user has entered: one zip a day with the database and the photos.
use std::{
    fs::{self, File},
    io::{BufWriter, Write},
    path::{Path, PathBuf},
    process::Stdio,
    sync::Arc,
    time::Duration,
};

use anyhow::{Context, bail};
use serde::Serialize;
use time::{Date, OffsetDateTime, format_description::well_known::Iso8601};
use tokio::{process::Command, sync::Mutex};
use ts_rs::TS;
use url::Url;
use zip::{CompressionMethod, ZipWriter, write::SimpleFileOptions};

const KEEP: usize = 14;
const CHECK_EVERY: Duration = Duration::from_hours(1);

/// How backups are doing, for the settings page.
#[derive(Clone, Debug, Default, Serialize, TS)]
#[ts(export)]
pub struct BackupStatus {
    /// Off unless the server was told where to keep them.
    pub enabled: bool,
    /// When the latest backup was made.
    #[serde(with = "time::serde::rfc3339::option")]
    #[ts(type = "string | null")]
    pub latest: Option<OffsetDateTime>,
    /// Whether the last attempt failed.
    pub failed: bool,
}

struct Inner {
    dir: PathBuf,
    images_dir: PathBuf,
    database_url: String,
    /// Whether the last attempt failed. Locked while one is being made, so there is only one.
    failed: Mutex<bool>,
}

#[derive(Clone, Default)]
pub struct Backups(Option<Arc<Inner>>);

impl Backups {
    pub fn new(dir: Option<PathBuf>, images_dir: PathBuf, database_url: String) -> Self {
        Self(dir.map(|dir| {
            Arc::new(Inner {
                dir,
                images_dir,
                database_url,
                failed: Mutex::new(false),
            })
        }))
    }

    pub async fn status(&self) -> BackupStatus {
        let Some(inner) = &self.0 else {
            return BackupStatus::default();
        };
        let failed = *inner.failed.lock().await;
        let latest = existing(&inner.dir)
            .pop()
            .and_then(|(_, path)| fs::metadata(path).ok()?.modified().ok())
            .map(OffsetDateTime::from);
        BackupStatus {
            enabled: true,
            latest,
            failed,
        }
    }

    /// Makes today's backup, replacing an earlier one from today. Returns where it is.
    /// Nothing if backups are off.
    pub async fn make(&self) -> anyhow::Result<Option<PathBuf>> {
        let Some(inner) = &self.0 else {
            return Ok(None);
        };
        let mut failed = inner.failed.lock().await;
        let made = make(inner, OffsetDateTime::now_utc().date()).await;
        *failed = made.is_err();
        made.map(Some)
    }

    /// Makes a backup whenever today has none, for as long as the app runs.
    pub async fn keep_daily(self) {
        let Some(inner) = &self.0 else { return };
        loop {
            let today = OffsetDateTime::now_utc().date();
            if existing(&inner.dir)
                .last()
                .is_none_or(|(day, _)| *day < today)
            {
                match self.make().await {
                    Ok(_) => tracing::info!("backed up"),
                    Err(e) => tracing::error!("backup failed: {e:#}"),
                }
            }
            tokio::time::sleep(CHECK_EVERY).await;
        }
    }
}

async fn make(inner: &Inner, today: Date) -> anyhow::Result<PathBuf> {
    let database = dump(&inner.database_url).await?;
    let (dir, images_dir) = (inner.dir.clone(), inner.images_dir.clone());
    tokio::task::spawn_blocking(move || {
        let path = dir.join(file_name(today));
        // Written beside it first, so a backup with the right name is always complete.
        let unfinished = path.with_extension("unfinished");
        write_zip(&unfinished, &database, &images_dir)?;
        fs::rename(&unfinished, &path)?;
        prune(&dir);
        Ok(path)
    })
    .await?
}

/// The whole database as SQL.
async fn dump(database_url: &str) -> anyhow::Result<Vec<u8>> {
    let mut url = Url::parse(database_url).context("DATABASE_URL")?;
    // Arguments are visible to everyone on the computer, so the password goes another way.
    let password = url.password().unwrap_or_default().to_owned();
    let password = percent_encoding::percent_decode_str(&password).decode_utf8()?;
    let _ = url.set_password(None);
    let output = Command::new("pg_dump")
        .args(["--no-owner", "--no-privileges", "--dbname"])
        .arg(url.as_str())
        .env("PGPASSWORD", password.as_ref())
        .stdin(Stdio::null())
        .kill_on_drop(true)
        .output()
        .await
        .context("running pg_dump")?;
    if !output.status.success() {
        bail!("pg_dump: {}", String::from_utf8_lossy(&output.stderr));
    }
    Ok(output.stdout)
}

fn write_zip(path: &Path, database: &[u8], images_dir: &Path) -> anyhow::Result<()> {
    let mut zip = ZipWriter::new(BufWriter::new(File::create(path)?));
    let options = SimpleFileOptions::default().large_file(true);
    zip.start_file("database.sql", options)?;
    zip.write_all(database)?;
    // Photos are compressed already.
    let options = options.compression_method(CompressionMethod::Stored);
    for entry in fs::read_dir(images_dir)? {
        let entry = entry?;
        let name = entry.file_name();
        let is_photo = Path::new(&name).extension().is_some_and(|e| e == "jpg");
        if let (true, Some(name)) = (is_photo, name.to_str()) {
            zip.start_file(format!("images/{name}"), options)?;
            std::io::copy(&mut File::open(entry.path())?, &mut zip)?;
        }
    }
    zip.finish()?.into_inner()?.sync_all()?;
    Ok(())
}

fn file_name(day: Date) -> String {
    format!("recipes-{day}.zip")
}

/// Daily backups, oldest first. Nothing else in the folder is ever touched.
fn existing(dir: &Path) -> Vec<(Date, PathBuf)> {
    let mut found: Vec<_> = fs::read_dir(dir)
        .into_iter()
        .flatten()
        .flatten()
        .filter_map(|entry| {
            let name = entry.file_name();
            let day = name
                .to_str()?
                .strip_prefix("recipes-")?
                .strip_suffix(".zip")?;
            Some((Date::parse(day, &Iso8601::DATE).ok()?, entry.path()))
        })
        .collect();
    found.sort();
    found
}

fn prune(dir: &Path) {
    let mut old = existing(dir);
    old.truncate(old.len().saturating_sub(KEEP));
    for (_, path) in old {
        if let Err(e) = fs::remove_file(&path) {
            tracing::warn!("could not delete {}: {e}", path.display());
        }
    }
}

#[cfg(test)]
mod tests {
    use std::io::Read;

    use time::macros::date;
    use zip::ZipArchive;

    use super::*;

    fn folder(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("recipes-{name}-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn keeps_two_weeks_and_leaves_other_files_alone() {
        let dir = folder("prune");
        let others = [
            "before.sql",
            "recipes-mine.zip",
            "recipes-2020-01-01.zip.txt",
        ];
        for other in others {
            fs::write(dir.join(other), "").unwrap();
        }
        let mut day = date!(2026 - 02 - 20);
        for _ in 0..20 {
            fs::write(dir.join(file_name(day)), "").unwrap();
            day = day.next_day().unwrap();
        }
        prune(&dir);
        let left = existing(&dir);
        assert_eq!(left.len(), KEEP);
        assert_eq!(left[0].0, date!(2026 - 02 - 26));
        assert_eq!(left[KEEP - 1].0, date!(2026 - 03 - 11));
        assert!(others.iter().all(|other| dir.join(other).exists()));
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn the_zip_has_the_database_and_photos() {
        let dir = folder("zip");
        fs::write(dir.join("1.jpg"), "photo").unwrap();
        fs::write(dir.join("notes.txt"), "").unwrap();
        let path = dir.join("out.zip");
        write_zip(&path, b"SELECT 1;", &dir).unwrap();
        let mut zip = ZipArchive::new(File::open(&path).unwrap()).unwrap();
        assert_eq!(zip.len(), 2);
        let mut text = String::new();
        zip.by_name("images/1.jpg")
            .unwrap()
            .read_to_string(&mut text)
            .unwrap();
        assert_eq!(text, "photo");
        drop(zip);
        fs::remove_dir_all(dir).unwrap();
    }
}
