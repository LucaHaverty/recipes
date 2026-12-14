use axum::{
    Json, Router,
    extract::{Path, State},
    http::StatusCode,
    routing::{get, put},
};
use sqlx::PgPool;

use crate::{
    db::tags::{self as db, Tag, TagInput},
    shared::{
        error::{ApiError, ApiResult},
        input::non_blank,
        state::AppState,
        viewer::Admin,
    },
};

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list))
        .route("/{id}", put(rename).delete(delete))
}

async fn list(State(pool): State<PgPool>) -> ApiResult<Json<Vec<Tag>>> {
    Ok(Json(db::list(&pool).await?))
}

async fn rename(
    _: Admin,
    State(pool): State<PgPool>,
    Path(id): Path<i32>,
    Json(input): Json<TagInput>,
) -> ApiResult<StatusCode> {
    let name = input.name.and_then(|n| non_blank(&n.to_lowercase()));
    let name = name.ok_or_else(|| ApiError::Invalid("Delete the tag to remove it".into()))?;
    db::rename(&pool, id, &name).await?;
    Ok(StatusCode::NO_CONTENT)
}

async fn delete(
    _: Admin,
    State(pool): State<PgPool>,
    Path(id): Path<i32>,
) -> ApiResult<StatusCode> {
    db::delete(&pool, id).await?;
    Ok(StatusCode::NO_CONTENT)
}
