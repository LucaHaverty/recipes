use axum::{
    Json, Router,
    extract::{Path, Query, State},
    http::StatusCode,
    routing::{get, post, put},
};
use serde::Deserialize;
use sqlx::PgPool;

use crate::{
    db::ingredients::{self as db, Ingredient, IngredientInput},
    shared::error::{ApiError, ApiResult},
};

pub fn router() -> Router<PgPool> {
    Router::new()
        .route("/", get(list).post(create))
        .route("/{id}", put(update).delete(delete))
        .route("/{id}/verify", post(verify))
}

async fn list(State(pool): State<PgPool>) -> ApiResult<Json<Vec<Ingredient>>> {
    Ok(Json(db::list(&pool).await?))
}

async fn create(
    State(pool): State<PgPool>,
    Json(input): Json<IngredientInput>,
) -> ApiResult<(StatusCode, Json<Ingredient>)> {
    let input = clean(input)?;
    let saved = db::create(&pool, &input)
        .await
        .map_err(|e| name_taken(e, &input))?;
    Ok((StatusCode::CREATED, Json(saved)))
}

#[derive(Deserialize)]
struct UpdateQuery {
    #[serde(default)]
    verify: bool,
}

async fn update(
    State(pool): State<PgPool>,
    Path(id): Path<i32>,
    Query(query): Query<UpdateQuery>,
    Json(input): Json<IngredientInput>,
) -> ApiResult<Json<Ingredient>> {
    let input = clean(input)?;
    let saved = db::update(&pool, id, &input, query.verify)
        .await
        .map_err(|e| name_taken(e, &input))?;
    Ok(Json(saved))
}

async fn verify(State(pool): State<PgPool>, Path(id): Path<i32>) -> ApiResult<Json<Ingredient>> {
    Ok(Json(db::verify(&pool, id).await?))
}

async fn delete(State(pool): State<PgPool>, Path(id): Path<i32>) -> ApiResult<StatusCode> {
    if db::delete(&pool, id).await? {
        Ok(StatusCode::NO_CONTENT)
    } else {
        Err(ApiError::NotFound)
    }
}

/// Blank text becomes missing. Numbers may be missing but not negative.
fn clean(mut input: IngredientInput) -> ApiResult<IngredientInput> {
    for text in [&mut input.name, &mut input.category, &mut input.notes] {
        *text = text.as_deref().and_then(non_blank);
    }
    input.aliases = input
        .aliases
        .map(|all| all.iter().filter_map(|a| non_blank(a)).collect());

    for (label, value) in [
        ("Price", input.price),
        ("Price amount", input.price_per_amount),
        ("Density", input.density_g_per_ml),
        ("Weight of one", input.each_weight_g),
    ] {
        if value.is_some_and(|v| v < 0.0) {
            return Err(ApiError::Invalid(format!("{label} cannot be negative")));
        }
    }
    Ok(input)
}

fn non_blank(text: &str) -> Option<String> {
    let trimmed = text.trim();
    (!trimmed.is_empty()).then(|| trimmed.to_owned())
}

fn name_taken(error: sqlx::Error, input: &IngredientInput) -> ApiError {
    let constraint = error.as_database_error().and_then(|e| e.constraint());
    match (constraint, &input.name) {
        (Some("ingredients_name_key"), Some(name)) => {
            ApiError::Conflict(format!("You already have an ingredient called {name}"))
        }
        _ => error.into(),
    }
}
