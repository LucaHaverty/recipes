use axum::{
    Json, Router,
    extract::{Path, State},
    http::StatusCode,
    routing::{get, put},
};
use sqlx::PgPool;

use crate::{
    db::{
        settings,
        stores::{self as db, Store, StoreInput},
    },
    shared::{
        error::{ApiError, ApiResult},
        input::{name_taken, text},
        state::AppState,
        viewer::Admin,
    },
};

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list).post(create))
        .route("/{id}", put(rename).delete(delete))
}

async fn list(State(pool): State<PgPool>) -> ApiResult<Json<Vec<Store>>> {
    Ok(Json(db::list(&pool).await?))
}

async fn create(
    _: Admin,
    State(pool): State<PgPool>,
    Json(mut input): Json<StoreInput>,
) -> ApiResult<(StatusCode, Json<Store>)> {
    text(&mut input.name);
    let name = input.name.as_deref();
    let saved = db::create(&pool, name).await.map_err(|e| taken(e, name))?;
    Ok((StatusCode::CREATED, Json(saved)))
}

async fn rename(
    _: Admin,
    State(pool): State<PgPool>,
    Path(id): Path<i32>,
    Json(mut input): Json<StoreInput>,
) -> ApiResult<Json<Store>> {
    text(&mut input.name);
    let name = input.name.as_deref();
    let saved = db::rename(&pool, id, name).await;
    Ok(Json(saved.map_err(|e| taken(e, name))?))
}

async fn delete(
    _: Admin,
    State(pool): State<PgPool>,
    Path(id): Path<i32>,
) -> ApiResult<StatusCode> {
    if settings::get(&pool).await?.store_id == Some(id) {
        let message = "This store is in use. Switch to another store before deleting it.";
        return Err(ApiError::Conflict(message.into()));
    }
    if db::delete(&pool, id).await? {
        Ok(StatusCode::NO_CONTENT)
    } else {
        Err(ApiError::NotFound)
    }
}

fn taken(error: sqlx::Error, name: Option<&str>) -> ApiError {
    name_taken(error, "stores_name_key", "a store", name)
}
