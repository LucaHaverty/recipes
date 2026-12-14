use axum::{
    Json, Router,
    extract::{Path, Query, State},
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
        costing::Book,
        shopping::{LeftOut, ShoppingChoice, ShoppingItem, choices, combine, flatten},
        units::unit_info,
    },
    shared::{
        error::{ApiError, ApiResult},
        input::{not_negative, text},
        state::AppState,
        viewer::Viewer,
    },
};

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list).post(add))
        .route("/recipes/{id}", get(recipe_choices).post(add_recipe))
        .route("/checked", put(check))
        .route("/remove", post(remove))
}

async fn list(State(pool): State<PgPool>, viewer: Viewer) -> ApiResult<Json<Vec<ShoppingItem>>> {
    let book = recipes::book(&pool).await?;
    Ok(Json(combine(&book, &db::list(&pool, viewer.id()).await?)))
}

async fn add(
    State(pool): State<PgPool>,
    viewer: Viewer,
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
    db::add(&mut tx, viewer.id(), &[row]).await?;
    tx.commit().await?;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Deserialize)]
struct Scale {
    scale: f64,
}

/// What adding the recipe would put on the list, to choose from first.
async fn recipe_choices(
    State(pool): State<PgPool>,
    Path(id): Path<i32>,
    Query(Scale { scale }): Query<Scale>,
) -> ApiResult<Json<Vec<ShoppingChoice>>> {
    let (book, rows) = recipe_rows(&pool, id, scale).await?;
    Ok(Json(choices(&book, &rows)))
}

#[derive(Deserialize)]
struct AddRecipe {
    scale: f64,
    /// Named, not numbered, so a recipe that changed meanwhile cannot mix them up.
    #[serde(default)]
    leave_out: Vec<LeftOut>,
}

async fn add_recipe(
    State(pool): State<PgPool>,
    viewer: Viewer,
    Path(id): Path<i32>,
    Json(AddRecipe { scale, leave_out }): Json<AddRecipe>,
) -> ApiResult<StatusCode> {
    let (_, mut rows) = recipe_rows(&pool, id, scale).await?;
    rows.retain(|row| !leave_out.iter().any(|left| left.covers(row)));
    let mut tx = pool.begin().await?;
    db::add(&mut tx, viewer.id(), &rows).await?;
    tx.commit().await?;
    Ok(StatusCode::NO_CONTENT)
}

async fn recipe_rows(pool: &PgPool, id: i32, scale: f64) -> ApiResult<(Book, Vec<Row>)> {
    not_negative(&[("Scale", Some(scale))])?;
    let book = recipes::book(pool).await?;
    if !book.recipes.contains_key(&id) {
        return Err(ApiError::NotFound);
    }
    let rows = flatten(&book, id, scale);
    Ok((book, rows))
}

#[derive(Deserialize)]
struct Checked {
    ids: Vec<i32>,
    checked: bool,
}

async fn check(
    State(pool): State<PgPool>,
    viewer: Viewer,
    Json(Checked { ids, checked }): Json<Checked>,
) -> ApiResult<StatusCode> {
    db::set_checked(&pool, viewer.id(), &ids, checked).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Deserialize)]
struct Ids {
    ids: Vec<i32>,
}

async fn remove(
    State(pool): State<PgPool>,
    viewer: Viewer,
    Json(Ids { ids }): Json<Ids>,
) -> ApiResult<StatusCode> {
    db::remove(&pool, viewer.id(), &ids).await?;
    Ok(StatusCode::NO_CONTENT)
}
