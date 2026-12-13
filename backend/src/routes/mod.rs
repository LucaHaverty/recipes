mod health;
mod ingredients;
mod settings;
mod stores;

use axum::{Router, routing::get};
use sqlx::PgPool;

use crate::shared::error::ApiError;

pub fn api(pool: PgPool) -> Router {
    Router::new()
        .route("/health", get(health::get))
        .nest("/ingredients", ingredients::router())
        .nest("/settings", settings::router())
        .nest("/stores", stores::router())
        .fallback(async || ApiError::NotFound)
        .with_state(pool)
}
