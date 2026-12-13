mod health;

use axum::{Router, routing::get};
use sqlx::PgPool;

use crate::shared::error::ApiError;

pub fn api(pool: PgPool) -> Router {
    Router::new()
        .route("/health", get(health::get))
        .fallback(async || ApiError::NotFound)
        .with_state(pool)
}
