use std::path::Path;

use axum::{
    Json, Router,
    extract::{Request, State},
    http::{
        HeaderValue,
        header::{CACHE_CONTROL, CONTENT_DISPOSITION},
    },
    response::{IntoResponse, Response},
    routing::get,
};
use tower::ServiceExt;
use tower_http::services::ServeFile;

use crate::shared::{
    backups::{BackupStatus, Backups},
    error::{ApiError, ApiResult},
    state::AppState,
    viewer::Admin,
};

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(status))
        .route("/download", get(download))
}

async fn status(_: Admin, State(backups): State<Backups>) -> Json<BackupStatus> {
    Json(backups.status().await)
}

/// Makes a new backup, so what is downloaded is never out of date.
async fn download(
    _: Admin,
    State(backups): State<Backups>,
    request: Request,
) -> ApiResult<Response> {
    let path = backups.make().await?.ok_or(ApiError::NotFound)?;
    let name = path.file_name().and_then(|name| Path::new(name).to_str());
    let attachment = format!("attachment; filename=\"{}\"", name.unwrap_or("recipes.zip"));
    let file = ServeFile::new(&path).oneshot(request).await;
    let mut response = file.map_err(anyhow::Error::from)?.into_response();
    let headers = response.headers_mut();
    headers.insert(
        CONTENT_DISPOSITION,
        HeaderValue::from_str(&attachment).map_err(anyhow::Error::from)?,
    );
    headers.insert(CACHE_CONTROL, HeaderValue::from_static("no-store"));
    Ok(response)
}
