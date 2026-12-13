//! Photo files on disk.
use std::{
    io::Cursor,
    path::{Path, PathBuf},
};

use anyhow::Context;
use image::{DynamicImage, ImageDecoder, ImageReader, codecs::jpeg::JpegEncoder};

use super::error::{ApiError, ApiResult};

const FULL: u32 = 1600;
const THUMB: u32 = 640;

/// Where photos are kept.
#[derive(Clone)]
pub struct Photos(pub PathBuf);

impl Photos {
    /// Saves an upload as two JPEGs, upright and without metadata such as where it was taken.
    /// Returns the names of the full and thumbnail files.
    pub async fn save(&self, upload: Vec<u8>) -> ApiResult<(String, String)> {
        let dir = self.0.clone();
        let saved = tokio::task::spawn_blocking(move || {
            let photo = decode(&upload).map_err(|e| {
                tracing::warn!("unreadable photo: {e:#}");
                ApiError::Invalid("That file is not a JPEG, PNG or WebP photo".into())
            })?;
            let stamp = time::OffsetDateTime::now_utc().unix_timestamp_nanos();
            let (full, thumb) = (format!("{stamp}.jpg"), format!("{stamp}-small.jpg"));
            write(&photo, FULL, &dir.join(&full))?;
            write(&photo, THUMB, &dir.join(&thumb))?;
            Ok((full, thumb))
        });
        saved.await.map_err(anyhow::Error::from)?
    }

    /// Best effort: a file left behind costs a little space, nothing more.
    pub async fn delete(&self, files: &[String]) {
        for file in files {
            if let Err(e) = tokio::fs::remove_file(self.0.join(file)).await {
                tracing::warn!("could not delete photo {file}: {e}");
            }
        }
    }
}

fn decode(upload: &[u8]) -> anyhow::Result<DynamicImage> {
    let reader = ImageReader::new(Cursor::new(upload)).with_guessed_format()?;
    let mut decoder = reader.into_decoder()?;
    let orientation = decoder.orientation()?;
    let mut photo = DynamicImage::from_decoder(decoder)?;
    photo.apply_orientation(orientation);
    Ok(photo)
}

fn write(photo: &DynamicImage, longest: u32, path: &Path) -> anyhow::Result<()> {
    let small = if photo.width().max(photo.height()) > longest {
        photo.resize(longest, longest, image::imageops::FilterType::CatmullRom)
    } else {
        photo.clone()
    };
    let mut bytes = Vec::new();
    small
        .to_rgb8()
        .write_with_encoder(JpegEncoder::new_with_quality(&mut bytes, 82))?;
    std::fs::write(path, bytes).with_context(|| format!("writing {}", path.display()))
}
