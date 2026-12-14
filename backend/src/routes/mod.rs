mod backups;
mod health;
mod images;
mod import;
mod ingredients;
mod recipes;
mod session;
mod settings;
mod shopping;
mod stores;
mod tags;

use axum::{Router, middleware::from_fn_with_state, routing::get};
use tower_http::services::ServeDir;

use crate::shared::{error::ApiError, state::AppState};

pub fn api(state: AppState) -> Router {
    let guarded = Router::new()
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
        .layer(from_fn_with_state(state.clone(), session::guard));
    Router::new()
        .route("/health", get(health::get))
        .nest("/session", session::router())
        .merge(guarded)
        .with_state(state)
}
