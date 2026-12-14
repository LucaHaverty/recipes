mod backups;
mod health;
mod images;
mod import;
mod ingredients;
mod recipes;
mod settings;
mod shopping;
mod stores;
mod tags;

use axum::{Router, routing::get};
use tower_http::services::ServeDir;

use crate::shared::{error::ApiError, state::AppState};

pub fn api(state: AppState) -> Router {
    Router::new()
        .route("/health", get(health::get))
        .nest("/backups", backups::router())
        .nest("/images", images::router())
        .nest_service("/images/files", ServeDir::new(&state.photos.0))
        .nest("/import", import::router())
        .nest("/recipes", recipes::router())
        .nest("/ingredients", ingredients::router())
        .nest("/settings", settings::router())
        .nest("/shopping", shopping::router())
        .nest("/tags", tags::router())
        .nest("/stores", stores::router())
        .fallback(async || ApiError::NotFound)
        .with_state(state)
}
