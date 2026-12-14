use axum::{
    Json, Router,
    extract::{Path, Query, State},
    http::StatusCode,
    routing::{get, post, put},
};
use serde::Deserialize;
use sqlx::PgPool;

use crate::{
    db::ingredients::{self as db, Ingredient, IngredientInput, PriceInput},
    shared::{
        error::{ApiError, ApiResult},
        input::{name_taken, non_blank, not_negative, text},
        state::AppState,
        viewer::{Admin, Viewer},
    },
};

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list).post(create))
        .route("/{id}", put(update).delete(delete))
        .route("/{id}/price", put(set_price))
        .route("/{id}/merge/{into}", post(merge))
        .route("/{id}/verify", post(verify))
        .route("/{id}/unverify", post(unverify))
}

async fn list(State(pool): State<PgPool>) -> ApiResult<Json<Vec<Ingredient>>> {
    Ok(Json(db::list(&pool).await?))
}

async fn create(
    State(pool): State<PgPool>,
    viewer: Viewer,
    Json(input): Json<IngredientInput>,
) -> ApiResult<(StatusCode, Json<Ingredient>)> {
    let input = clean(input)?;
    let saved = db::create(&pool, &input, &viewer)
        .await
        .map_err(|e| taken(e, &input))?;
    Ok((StatusCode::CREATED, Json(saved)))
}

#[derive(Deserialize)]
struct UpdateQuery {
    #[serde(default)]
    verify: bool,
}

async fn update(
    State(pool): State<PgPool>,
    viewer: Viewer,
    Path(id): Path<i32>,
    Query(query): Query<UpdateQuery>,
    Json(input): Json<IngredientInput>,
) -> ApiResult<Json<Ingredient>> {
    check_edit(&pool, &viewer, id).await?;
    if query.verify {
        viewer.check_admin()?;
    }
    let input = clean(input)?;
    let saved = db::update(&pool, id, &input, query.verify, &viewer)
        .await
        .map_err(|e| taken(e, &input))?;
    Ok(Json(saved))
}

async fn set_price(
    State(pool): State<PgPool>,
    viewer: Viewer,
    Path(id): Path<i32>,
    Json(input): Json<PriceInput>,
) -> ApiResult<Json<Ingredient>> {
    check_edit(&pool, &viewer, id).await?;
    check_price(&input)?;
    let mut db = pool.acquire().await?;
    db::set_price(&mut db, id, &input).await?;
    if !viewer.is_admin() {
        db::set_verified(&mut db, id, false).await?;
    }
    Ok(Json(db::get(&mut db, id).await?))
}

async fn verify(_: Admin, pool: State<PgPool>, id: Path<i32>) -> ApiResult<Json<Ingredient>> {
    set_verified(pool, id, true).await
}

async fn unverify(_: Admin, pool: State<PgPool>, id: Path<i32>) -> ApiResult<Json<Ingredient>> {
    set_verified(pool, id, false).await
}

async fn set_verified(
    State(pool): State<PgPool>,
    Path(id): Path<i32>,
    verified: bool,
) -> ApiResult<Json<Ingredient>> {
    let mut db = pool.acquire().await?;
    db::set_verified(&mut db, id, verified).await?;
    Ok(Json(db::get(&mut db, id).await?))
}

async fn merge(
    _: Admin,
    State(pool): State<PgPool>,
    Path((id, into)): Path<(i32, i32)>,
) -> ApiResult<Json<Ingredient>> {
    if id == into {
        return Err(ApiError::Invalid("Pick a different ingredient".into()));
    }
    // Checked first, so a wrong address reads as missing and not as a database error.
    db::get(&mut *pool.acquire().await?, into).await?;
    Ok(Json(db::merge(&pool, id, into).await?))
}

async fn delete(
    _: Admin,
    State(pool): State<PgPool>,
    Path(id): Path<i32>,
) -> ApiResult<StatusCode> {
    if db::delete(&pool, id).await? {
        Ok(StatusCode::NO_CONTENT)
    } else {
        Err(ApiError::NotFound)
    }
}

async fn check_edit(pool: &PgPool, viewer: &Viewer, id: i32) -> ApiResult<()> {
    let ingredient = db::get(&mut *pool.acquire().await?, id).await?;
    viewer.check_edit(ingredient.created_by)
}

fn clean(mut input: IngredientInput) -> ApiResult<IngredientInput> {
    text(&mut input.name);
    text(&mut input.category);
    text(&mut input.notes);
    input.aliases = input
        .aliases
        .map(|all| all.iter().filter_map(|a| non_blank(a)).collect());
    check_price(&input.price)?;
    not_negative(&[
        ("Density", input.density_g_per_ml),
        ("Weight of one", input.each_weight_g),
    ])?;
    Ok(input)
}

fn check_price(input: &PriceInput) -> ApiResult<()> {
    not_negative(&[
        ("Price", input.price),
        ("Price amount", input.price_per_amount),
    ])
}

fn taken(error: sqlx::Error, input: &IngredientInput) -> ApiError {
    name_taken(
        error,
        "ingredients_name_key",
        "an ingredient",
        input.name.as_deref(),
    )
}
