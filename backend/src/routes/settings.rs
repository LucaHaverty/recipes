use axum::{Json, Router, extract::State, routing::get};
use serde_json::{Map, Value};
use sqlx::PgPool;

use crate::{
    db::{
        settings::{self as db, Settings},
        stores,
    },
    shared::{
        error::{ApiError, ApiResult},
        state::AppState,
        viewer::Admin,
    },
};

pub fn router() -> Router<AppState> {
    Router::new().route("/", get(read).patch(change))
}

async fn read(State(pool): State<PgPool>) -> ApiResult<Json<Settings>> {
    Ok(Json(db::get(&pool).await?))
}

/// Takes any subset of `Settings` and leaves the rest alone.
async fn change(
    _: Admin,
    State(pool): State<PgPool>,
    Json(changes): Json<Map<String, Value>>,
) -> ApiResult<Json<Settings>> {
    let mut merged = serde_json::to_value(db::get(&pool).await?).map_err(anyhow::Error::from)?;
    for (key, value) in &changes {
        let Some(slot) = merged.get_mut(key) else {
            return Err(ApiError::Invalid(format!(
                "There is no setting called {key}"
            )));
        };
        *slot = value.clone();
    }
    let merged: Settings = serde_json::from_value(merged)
        .map_err(|e| ApiError::Invalid(format!("That setting is not valid: {e}")))?;
    if !(0.0..=0.5).contains(&merged.rounding_tolerance)
        || !(1..=15).contains(&merged.exact_digits)
        || !(1.0..=64.0).contains(&merged.cups_from_tbsp)
    {
        return Err(ApiError::Invalid("That number is out of range".into()));
    }
    if changes.contains_key("store_id") {
        let known = stores::list(&pool).await?;
        if !known.iter().any(|s| Some(s.id) == merged.store_id) {
            return Err(ApiError::Invalid("That store does not exist".into()));
        }
    }
    db::set(&pool, &changes).await?;
    Ok(Json(merged))
}
