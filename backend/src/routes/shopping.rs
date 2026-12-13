use axum::{
    Json, Router,
    extract::{Path, State},
    http::StatusCode,
    routing::{get, post, put},
};
use serde::Deserialize;
use sqlx::PgPool;

use crate::{
    db::{
        recipes,
        shopping::{self as db, Row, ShoppingInput},
    },
    domain::{
        shopping::{ShoppingItem, combine, flatten},
        units::unit_info,
    },
    shared::{
        error::{ApiError, ApiResult},
        input::{not_negative, text},
        state::AppState,
    },
};

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list).post(add))
        .route("/recipes/{id}", post(add_recipe))
        .route("/checked", put(check))
        .route("/remove", post(remove))
}

async fn list(State(pool): State<PgPool>) -> ApiResult<Json<Vec<ShoppingItem>>> {
    let book = recipes::book(&pool).await?;
    Ok(Json(combine(&book, &db::list(&pool).await?)))
}

async fn add(
    State(pool): State<PgPool>,
    Json(mut input): Json<ShoppingInput>,
) -> ApiResult<StatusCode> {
    text(&mut input.name);
    text(&mut input.entered_unit);
    not_negative(&[("Quantity", input.qty_min), ("Quantity", input.qty_max)])?;
    let (_, base) = unit_info(input.entered_unit.as_deref());
    let row = Row {
        ingredient_id: input.ingredient_id,
        name: input.name,
        qty_min: input.qty_min.map(|q| q * base),
        qty_max: input.qty_max.map(|q| q * base),
        entered_unit: input.entered_unit,
        ..Row::default()
    };
    let mut tx = pool.begin().await?;
    db::add(&mut tx, &[row]).await?;
    tx.commit().await?;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Deserialize)]
struct Scale {
    scale: f64,
}

async fn add_recipe(
    State(pool): State<PgPool>,
    Path(id): Path<i32>,
    Json(Scale { scale }): Json<Scale>,
) -> ApiResult<StatusCode> {
    not_negative(&[("Scale", Some(scale))])?;
    let book = recipes::book(&pool).await?;
    if !book.recipes.contains_key(&id) {
        return Err(ApiError::NotFound);
    }
    let mut tx = pool.begin().await?;
    db::add(&mut tx, &flatten(&book, id, scale)).await?;
    tx.commit().await?;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Deserialize)]
struct Checked {
    ids: Vec<i32>,
    checked: bool,
}

async fn check(
    State(pool): State<PgPool>,
    Json(Checked { ids, checked }): Json<Checked>,
) -> ApiResult<StatusCode> {
    db::set_checked(&pool, &ids, checked).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Deserialize)]
struct Ids {
    ids: Vec<i32>,
}

async fn remove(State(pool): State<PgPool>, Json(Ids { ids }): Json<Ids>) -> ApiResult<StatusCode> {
    db::remove(&pool, &ids).await?;
    Ok(StatusCode::NO_CONTENT)
}
