pub mod db;
pub mod domain;
pub mod routes;
pub mod shared;

use std::path::Path;

use shared::state::AppState;

use axum::{
    Router,
    http::{HeaderValue, header::CACHE_CONTROL},
};
use tower::ServiceBuilder;
use tower_http::{
    compression::CompressionLayer,
    services::{ServeDir, ServeFile},
    set_header::SetResponseHeaderLayer,
    trace::TraceLayer,
};

/// The whole app: JSON under `/api`, the built frontend everywhere else.
pub fn app(state: AppState, static_dir: &Path) -> Router {
    // Vite puts content hashes in asset names, so they never change.
    let assets = ServiceBuilder::new()
        .layer(SetResponseHeaderLayer::if_not_present(
            CACHE_CONTROL,
            HeaderValue::from_static("public, max-age=31536000, immutable"),
        ))
        .service(ServeDir::new(static_dir.join("assets")));
    let pages = ServeDir::new(static_dir).fallback(ServeFile::new(static_dir.join("index.html")));

    Router::new()
        .nest("/api", routes::api(state))
        .nest_service("/assets", assets)
        .fallback_service(pages)
        .layer(CompressionLayer::new())
        .layer(TraceLayer::new_for_http())
}
