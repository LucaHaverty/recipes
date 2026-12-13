mod health;
mod ingredients;

use axum::{Router, routing::get};
use sqlx::PgPool;

use crate::shared::error::ApiError;

pub fn api(pool: PgPool) -> Router {
    Router::new()
        .route("/health", get(health::get))
        .nest("/ingredients", ingredients::router())
        .fallback(async || ApiError::NotFound)
        .with_state(pool)
}
