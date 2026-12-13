use axum::{Json, extract::State};
use serde::Serialize;
use sqlx::PgPool;
use ts_rs::TS;

use crate::shared::error::ApiResult;

#[derive(Serialize, TS)]
#[ts(export)]
pub struct Health {
    pub version: &'static str,
    pub postgres: String,
}

pub async fn get(State(pool): State<PgPool>) -> ApiResult<Json<Health>> {
    let postgres = sqlx::query_scalar("SELECT current_setting('server_version')")
        .fetch_one(&pool)
        .await?;
    Ok(Json(Health {
        version: env!("CARGO_PKG_VERSION"),
        postgres,
    }))
}
