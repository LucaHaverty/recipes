use std::collections::{BTreeSet, HashSet};

use axum::{
    Json, Router,
    extract::{Path, State},
    http::StatusCode,
    routing::{get, put},
};
use serde::{Deserialize, Serialize};
use sqlx::PgPool;
use ts_rs::TS;

use crate::{
    db::recipes::{self as db, Line, Recipe, RecipeInput, Step},
    domain::costing::{Book, Coster, LineCost, RecipeCost},
    shared::{
        error::{ApiError, ApiResult},
        input::{non_blank, not_negative, text},
        photos::Photos,
        state::AppState,
        viewer::Viewer,
    },
};

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list).post(create))
        .route("/{id}", get(read).put(update).delete(delete))
        .route("/{id}/rating", put(rate))
        .route("/{id}/favorite", put(favorite))
}

/// What the library needs to show, search, filter and sort.
#[derive(Serialize, TS)]
#[ts(export)]
pub struct RecipeSummary {
    #[serde(flatten)]
    #[ts(flatten)]
    recipe: Recipe,
    cost: RecipeCost,
    /// Ingredients, sub-recipes and text, for searching.
    line_names: Vec<String>,
    /// Including those inside sub-recipes.
    ingredient_ids: BTreeSet<i32>,
}

#[derive(Serialize, TS)]
#[ts(export)]
pub struct RecipeDetail {
    #[serde(flatten)]
    #[ts(flatten)]
    recipe: Recipe,
    cost: RecipeCost,
    lines: Vec<CostedLine>,
    steps: Vec<Step>,
    used_in: Vec<RecipeLink>,
}

#[derive(Serialize, TS)]
#[ts(export)]
pub struct CostedLine {
    #[serde(flatten)]
    #[ts(flatten)]
    line: Line,
    #[serde(flatten)]
    #[ts(flatten)]
    cost: LineCost,
}

#[derive(Serialize, TS)]
#[ts(export)]
pub struct RecipeLink {
    id: i32,
    title: Option<String>,
}

async fn list(State(pool): State<PgPool>) -> ApiResult<Json<Vec<RecipeSummary>>> {
    let book = db::book(&pool).await?;
    let mut coster = Coster::new(&book);
    let summaries = book.recipes.values().map(|recipe| {
        let mut ingredient_ids = BTreeSet::new();
        collect_ingredients(&book, recipe.id, &mut HashSet::new(), &mut ingredient_ids);
        RecipeSummary {
            cost: (*coster.recipe(recipe.id)).clone(),
            line_names: lines(&book, recipe.id)
                .iter()
                .filter_map(|l| l.name.clone().or_else(|| l.free_text.clone()))
                .collect(),
            ingredient_ids,
            recipe: recipe.clone(),
        }
    });
    Ok(Json(summaries.collect()))
}

fn lines(book: &Book, id: i32) -> &[Line] {
    book.lines.get(&id).map_or(&[], Vec::as_slice)
}

fn collect_ingredients(book: &Book, id: i32, seen: &mut HashSet<i32>, found: &mut BTreeSet<i32>) {
    if !seen.insert(id) {
        return;
    }
    for line in lines(book, id) {
        found.extend(line.ingredient_id);
        if let Some(sub) = line.sub_recipe_id {
            collect_ingredients(book, sub, seen, found);
        }
    }
}

async fn read(State(pool): State<PgPool>, Path(id): Path<i32>) -> ApiResult<Json<RecipeDetail>> {
    detail(&pool, id).await
}

async fn detail(pool: &PgPool, id: i32) -> ApiResult<Json<RecipeDetail>> {
    let steps = db::steps(pool, id).await?;
    let book = db::book(pool).await?;
    let recipe = book.recipes.get(&id).ok_or(ApiError::NotFound)?.clone();
    let cost = Coster::new(&book).recipe(id);
    let used_in = book.recipes.values().filter(|r| {
        lines(&book, r.id)
            .iter()
            .any(|line| line.sub_recipe_id == Some(id))
    });
    Ok(Json(RecipeDetail {
        recipe,
        lines: lines(&book, id)
            .iter()
            .cloned()
            .zip(cost.lines.iter().cloned())
            .map(|(line, cost)| CostedLine { line, cost })
            .collect(),
        cost: (*cost).clone(),
        steps,
        used_in: used_in
            .map(|r| RecipeLink {
                id: r.id,
                title: r.title.clone(),
            })
            .collect(),
    }))
}

async fn create(
    State(pool): State<PgPool>,
    State(photos): State<Photos>,
    viewer: Viewer,
    Json(input): Json<RecipeInput>,
) -> ApiResult<(StatusCode, Json<RecipeDetail>)> {
    let saved = save(&pool, &photos, &viewer, None, input).await?;
    Ok((StatusCode::CREATED, saved))
}

async fn update(
    State(pool): State<PgPool>,
    State(photos): State<Photos>,
    viewer: Viewer,
    Path(id): Path<i32>,
    Json(input): Json<RecipeInput>,
) -> ApiResult<Json<RecipeDetail>> {
    check_edit(&pool, &viewer, id).await?;
    save(&pool, &photos, &viewer, Some(id), input).await
}

async fn check_edit(pool: &PgPool, viewer: &Viewer, id: i32) -> ApiResult<()> {
    viewer.check_edit(db::creator(pool, id).await?)
}

async fn save(
    pool: &PgPool,
    photos: &Photos,
    viewer: &Viewer,
    id: Option<i32>,
    input: RecipeInput,
) -> ApiResult<Json<RecipeDetail>> {
    match db::save(pool, id, &clean(input)?, viewer).await? {
        Ok(saved) => {
            photos.delete(&saved.unused_files).await;
            detail(pool, saved.id).await
        }
        Err(db::Cycle(title)) => {
            let title = title.unwrap_or_else(|| "Untitled recipe".into());
            Err(ApiError::Invalid(format!(
                "{title} already uses this recipe, so this recipe cannot use {title}"
            )))
        }
    }
}

async fn delete(
    State(pool): State<PgPool>,
    State(photos): State<Photos>,
    viewer: Viewer,
    Path(id): Path<i32>,
) -> ApiResult<StatusCode> {
    check_edit(&pool, &viewer, id).await?;
    let unused_files = db::delete(&pool, id).await?;
    photos.delete(&unused_files).await;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Deserialize)]
struct Rating {
    rating: Option<i32>,
}

async fn rate(
    State(pool): State<PgPool>,
    viewer: Viewer,
    Path(id): Path<i32>,
    Json(Rating { rating }): Json<Rating>,
) -> ApiResult<StatusCode> {
    check_edit(&pool, &viewer, id).await?;
    if rating.is_some_and(|r| !(1..=5).contains(&r)) {
        return Err(ApiError::Invalid("A rating is 1 to 5".into()));
    }
    db::set_rating(&pool, id, rating).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Deserialize)]
struct Favorite {
    is_favorite: bool,
}

async fn favorite(
    State(pool): State<PgPool>,
    viewer: Viewer,
    Path(id): Path<i32>,
    Json(Favorite { is_favorite }): Json<Favorite>,
) -> ApiResult<StatusCode> {
    check_edit(&pool, &viewer, id).await?;
    db::set_favorite(&pool, id, is_favorite).await?;
    Ok(StatusCode::NO_CONTENT)
}

fn clean(mut input: RecipeInput) -> ApiResult<RecipeInput> {
    for field in [
        &mut input.title,
        &mut input.description,
        &mut input.notes,
        &mut input.source,
        &mut input.servings_unit,
        &mut input.yield_unit,
    ] {
        text(field);
    }
    not_negative(&[
        ("Servings", input.servings),
        ("Yield", input.yield_amount),
        ("Density", input.density_g_per_ml),
        ("Active time", input.active_minutes.map(f64::from)),
        ("Passive time", input.passive_minutes.map(f64::from)),
    ])?;
    input.tags = input
        .tags
        .iter()
        .filter_map(|tag| non_blank(&tag.to_lowercase()))
        .collect();
    for line in &mut input.lines {
        for field in [
            &mut line.name,
            &mut line.group_label,
            &mut line.prep_note,
            &mut line.entered_unit,
        ] {
            text(field);
        }
        not_negative(&[("Quantity", line.qty_min), ("Quantity", line.qty_max)])?;
    }
    for step in &mut input.steps {
        text(&mut step.text);
        not_negative(&[("Timer", step.timer_minutes)])?;
    }
    Ok(input)
}
