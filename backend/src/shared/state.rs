use axum::extract::FromRef;
use sqlx::PgPool;

use super::photos::Photos;

/// What request handlers can ask for, one part at a time.
#[derive(Clone)]
pub struct AppState {
    pub pool: PgPool,
    pub photos: Photos,
}

impl FromRef<AppState> for PgPool {
    fn from_ref(state: &AppState) -> Self {
        state.pool.clone()
    }
}

impl FromRef<AppState> for Photos {
    fn from_ref(state: &AppState) -> Self {
        state.photos.clone()
    }
}
