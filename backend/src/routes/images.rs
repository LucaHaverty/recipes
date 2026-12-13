use axum::{
    Json, Router,
    body::Bytes,
    extract::{DefaultBodyLimit, State},
    http::StatusCode,
    routing::post,
};
use sqlx::PgPool;

use crate::{
    db::images::{self as db, Image},
    shared::{error::ApiResult, photos::Photos, state::AppState},
};

const MAX_UPLOAD: usize = 40 * 1024 * 1024;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", post(upload))
        .layer(DefaultBodyLimit::max(MAX_UPLOAD))
}

/// Takes the photo itself as the body. Saving a recipe with the returned id attaches it.
async fn upload(
    State(pool): State<PgPool>,
    State(photos): State<Photos>,
    body: Bytes,
) -> ApiResult<(StatusCode, Json<Image>)> {
    let (full, thumb) = photos.save(body.into()).await?;
    let image = db::create(&pool, &full, &thumb).await?;
    Ok((StatusCode::CREATED, Json(image)))
}
