use axum::extract::FromRef;
use sqlx::PgPool;

use super::{backups::Backups, login::Login, photos::Photos};

/// What request handlers can ask for, one part at a time.
#[derive(Clone)]
pub struct AppState {
    pub pool: PgPool,
    pub photos: Photos,
    pub backups: Backups,
    pub login: Login,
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

impl FromRef<AppState> for Backups {
    fn from_ref(state: &AppState) -> Self {
        state.backups.clone()
    }
}

impl FromRef<AppState> for Login {
    fn from_ref(state: &AppState) -> Self {
        state.login.clone()
    }
}
