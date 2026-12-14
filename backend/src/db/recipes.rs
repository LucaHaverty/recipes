use std::collections::HashMap;

use serde::{Deserialize, Serialize};
use sqlx::{FromRow, PgConnection, PgPool};
use time::OffsetDateTime;
use ts_rs::TS;

use super::{
    images::{self, Image, ImageInput},
    ingredients, settings, stores,
};
use crate::domain::{
    costing::Book,
    units::{Kind, Unit, UnitSystem, unit_info},
};
use crate::shared::viewer::Viewer;

#[derive(Clone, Debug, Serialize, FromRow, TS)]
#[ts(export)]
pub struct Recipe {
    pub id: i32,
    pub title: Option<String>,
    pub description: Option<String>,
    pub notes: Option<String>,
    pub source: Option<String>,
    pub rating: Option<i32>,
    pub is_favorite: Option<bool>,
    pub servings: Option<f64>,
    pub servings_unit: Option<String>,
    /// One batch, in g, ml or items. Used when another recipe includes this one.
    pub yield_qty: Option<f64>,
    pub yield_kind: Option<Kind>,
    pub yield_unit: Option<String>,
    pub density_g_per_ml: Option<f64>,
    pub active_minutes: Option<i32>,
    pub passive_minutes: Option<i32>,
    #[sqlx(json)]
    pub tags: Vec<String>,
    /// The first is the cover.
    #[sqlx(json)]
    pub images: Vec<Image>,
    #[serde(with = "time::serde::rfc3339")]
    #[ts(type = "string")]
    pub created_at: OffsetDateTime,
    #[serde(with = "time::serde::rfc3339")]
    #[ts(type = "string")]
    pub updated_at: OffsetDateTime,
    /// The account that added it, and its name.
    pub created_by: Option<i32>,
    pub author: Option<String>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, TS, sqlx::Type)]
#[serde(rename_all = "snake_case")]
#[sqlx(type_name = "text", rename_all = "snake_case")]
#[ts(export)]
pub enum QtyMode {
    Exact,
    Range,
    ToTaste,
    Pinch,
    Unspecified,
}

/// One ingredient, sub-recipe or piece of text, with what is needed to show its amount.
#[derive(Clone, Debug, Serialize, FromRow, TS)]
#[ts(export)]
pub struct Line {
    pub recipe_id: Option<i32>,
    pub ingredient_id: Option<i32>,
    pub sub_recipe_id: Option<i32>,
    pub free_text: Option<String>,
    /// Of the ingredient or sub-recipe.
    pub name: Option<String>,
    pub group_label: Option<String>,
    pub prep_note: Option<String>,
    pub optional: Option<bool>,
    pub qty_mode: Option<QtyMode>,
    /// In g, ml or items.
    pub qty_min: Option<f64>,
    pub qty_max: Option<f64>,
    /// A unit, or a counted word such as "clove". "batch" is a whole sub-recipe.
    pub entered_unit: Option<String>,
    pub display_override: Option<Unit>,
    pub density_g_per_ml: Option<f64>,
    pub each_weight_g: Option<f64>,
    pub is_liquid: Option<bool>,
    pub default_unit: Option<Unit>,
    pub default_unit_system: Option<UnitSystem>,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize, FromRow, TS)]
#[serde(default)]
#[ts(export)]
pub struct Step {
    pub text: Option<String>,
    pub timer_minutes: Option<f64>,
    pub is_passive: Option<bool>,
}

/// A whole recipe as the editor saves it. Anything left out is cleared.
#[derive(Default, Deserialize, TS)]
#[serde(default)]
#[ts(export, optional_fields = nullable)]
pub struct RecipeInput {
    pub title: Option<String>,
    pub description: Option<String>,
    pub notes: Option<String>,
    pub source: Option<String>,
    pub servings: Option<f64>,
    pub servings_unit: Option<String>,
    /// In `yield_unit`.
    pub yield_amount: Option<f64>,
    pub yield_unit: Option<String>,
    pub density_g_per_ml: Option<f64>,
    pub active_minutes: Option<i32>,
    pub passive_minutes: Option<i32>,
    pub tags: Vec<String>,
    pub images: Vec<ImageInput>,
    pub lines: Vec<LineInput>,
    pub steps: Vec<Step>,
}

#[derive(Default, Deserialize, TS)]
#[serde(default)]
#[ts(export, optional_fields = nullable)]
pub struct LineInput {
    pub ingredient_id: Option<i32>,
    pub sub_recipe_id: Option<i32>,
    /// Used when neither id is given, or what it points at is gone.
    pub name: Option<String>,
    /// Link to the ingredient called `name`, creating it if needed. Otherwise `name` stays text.
    pub link: bool,
    pub group_label: Option<String>,
    pub prep_note: Option<String>,
    pub optional: Option<bool>,
    pub qty_mode: Option<QtyMode>,
    /// In `entered_unit`.
    pub qty_min: Option<f64>,
    pub qty_max: Option<f64>,
    pub entered_unit: Option<String>,
    pub display_override: Option<Unit>,
}

/// Everything needed to cost and list recipes. Small enough to read whole.
pub async fn book(pool: &PgPool) -> anyhow::Result<Book> {
    let recipes: Vec<Recipe> = sqlx::query_as(
        "SELECT r.*,
             (SELECT username FROM accounts a WHERE a.id = r.created_by) AS author,
             (SELECT coalesce(jsonb_agg(t.name ORDER BY t.name), '[]')
              FROM recipe_tags rt JOIN tags t ON t.id = rt.tag_id
              WHERE rt.recipe_id = r.id) AS tags,
             (SELECT coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'full', i.file_path,
                  'thumb', i.thumb_path, 'caption', i.caption) ORDER BY i.sort_order, i.id), '[]')
              FROM images i WHERE i.recipe_id = r.id) AS images
         FROM recipes r",
    )
    .fetch_all(pool)
    .await?;
    let all_lines: Vec<Line> = sqlx::query_as(
        "SELECT l.*, coalesce(i.name, r.title) AS name,
             coalesce(i.density_g_per_ml, r.density_g_per_ml) AS density_g_per_ml,
             i.each_weight_g, i.is_liquid, i.default_unit, i.default_unit_system
         FROM recipe_lines l
         LEFT JOIN ingredients i ON i.id = l.ingredient_id
         LEFT JOIN recipes r ON r.id = l.sub_recipe_id
         ORDER BY l.sort_order, l.id",
    )
    .fetch_all(pool)
    .await?;
    let store_id = settings::get(pool).await?.store_id;
    let store = stores::list(pool).await?;
    let store = store.into_iter().find(|s| Some(s.id) == store_id);

    let mut lines: HashMap<i32, Vec<Line>> = HashMap::new();
    for line in all_lines {
        if let Some(id) = line.recipe_id {
            lines.entry(id).or_default().push(line);
        }
    }
    let ingredients = ingredients::list(pool).await?;
    Ok(Book {
        recipes: recipes.into_iter().map(|r| (r.id, r)).collect(),
        lines,
        ingredients: ingredients.into_iter().map(|i| (i.id, i)).collect(),
        store: store
            .and_then(|s| s.name)
            .unwrap_or_else(|| "this store".into()),
    })
}

pub async fn steps(pool: &PgPool, recipe_id: i32) -> sqlx::Result<Vec<Step>> {
    sqlx::query_as(
        "SELECT text, timer_minutes, is_passive FROM steps
         WHERE recipe_id = $1 ORDER BY sort_order, id",
    )
    .bind(recipe_id)
    .fetch_all(pool)
    .await
}

pub async fn creator(pool: &PgPool, id: i32) -> sqlx::Result<Option<i32>> {
    sqlx::query_scalar("SELECT created_by FROM recipes WHERE id = $1")
        .bind(id)
        .fetch_one(pool)
        .await
}

pub struct Saved {
    pub id: i32,
    /// Photos the recipe no longer has.
    pub unused_files: Vec<String>,
}

/// Creates when there is no `id`. Everything is replaced in one transaction, so a save that fails
/// leaves the recipe as it was. `Err(Cycle)` names the sub-recipe that already uses this one.
pub async fn save(
    pool: &PgPool,
    id: Option<i32>,
    input: &RecipeInput,
    viewer: &Viewer,
) -> sqlx::Result<Result<Saved, Cycle>> {
    let mut tx = pool.begin().await?;
    let id = match id {
        Some(id) => id,
        None => {
            sqlx::query_scalar("INSERT INTO recipes (created_by) VALUES ($1) RETURNING id")
                .bind(viewer.id())
                .fetch_one(&mut *tx)
                .await?
        }
    };
    write_recipe(&mut tx, id, input).await?;
    for table in ["recipe_lines", "steps", "recipe_tags"] {
        let sql = format!("DELETE FROM {table} WHERE recipe_id = $1");
        sqlx::query(sqlx::AssertSqlSafe(sql))
            .bind(id)
            .execute(&mut *tx)
            .await?;
    }
    for (order, line) in (0..).zip(&input.lines) {
        write_line(&mut tx, id, order, line, viewer).await?;
    }
    if let Some(title) = cycle(&mut tx, id).await? {
        return Ok(Err(Cycle(title)));
    }
    for (order, step) in (0..).zip(&input.steps) {
        sqlx::query(
            "INSERT INTO steps (recipe_id, sort_order, text, timer_minutes, is_passive)
             VALUES ($1, $2, $3, $4, $5)",
        )
        .bind(id)
        .bind(order)
        .bind(&step.text)
        .bind(step.timer_minutes)
        .bind(step.is_passive)
        .execute(&mut *tx)
        .await?;
    }
    sqlx::query("INSERT INTO tags (name) SELECT unnest($1::text[]) ON CONFLICT DO NOTHING")
        .bind(&input.tags)
        .execute(&mut *tx)
        .await?;
    sqlx::query("INSERT INTO recipe_tags SELECT $1, id FROM tags WHERE name = ANY($2)")
        .bind(id)
        .bind(&input.tags)
        .execute(&mut *tx)
        .await?;
    let unused_files = images::set(&mut tx, id, &input.images).await?;
    tx.commit().await?;
    Ok(Ok(Saved { id, unused_files }))
}

pub struct Cycle(pub Option<String>);

async fn write_recipe(db: &mut PgConnection, id: i32, input: &RecipeInput) -> sqlx::Result<()> {
    let (kind, base) = unit_info(input.yield_unit.as_deref());
    // RETURNING makes a missing row an error instead of a silent no-op.
    sqlx::query(
        "UPDATE recipes SET title = $1, description = $2, notes = $3, source = $4, servings = $5,
             servings_unit = $6, yield_qty = $7, yield_kind = $8, yield_unit = $9,
             density_g_per_ml = $10, active_minutes = $11, passive_minutes = $12,
             updated_at = now()
         WHERE id = $13 RETURNING id",
    )
    .bind(&input.title)
    .bind(&input.description)
    .bind(&input.notes)
    .bind(&input.source)
    .bind(input.servings)
    .bind(&input.servings_unit)
    .bind(input.yield_amount.map(|amount| amount * base))
    .bind(input.yield_amount.map(|_| kind))
    .bind(&input.yield_unit)
    .bind(input.density_g_per_ml)
    .bind(input.active_minutes)
    .bind(input.passive_minutes)
    .bind(id)
    .fetch_one(db)
    .await?;
    Ok(())
}

async fn write_line(
    db: &mut PgConnection,
    recipe_id: i32,
    order: i32,
    line: &LineInput,
    viewer: &Viewer,
) -> sqlx::Result<()> {
    // What the line points at may have been deleted while it was being edited.
    let sub_recipe_id: Option<i32> = sqlx::query_scalar("SELECT id FROM recipes WHERE id = $1")
        .bind(line.sub_recipe_id)
        .fetch_optional(&mut *db)
        .await?;
    let mut ingredient_id = None;
    if sub_recipe_id.is_none() {
        ingredient_id = sqlx::query_scalar(
            "SELECT id FROM ingredients
             WHERE id = $1 OR ($3 AND (lower(name) = lower($2) OR EXISTS (
                 SELECT FROM jsonb_array_elements_text(aliases) a WHERE lower(a) = lower($2))))
             ORDER BY id = $1 DESC NULLS LAST, lower(name) = lower($2) DESC NULLS LAST LIMIT 1",
        )
        .bind(line.ingredient_id)
        .bind(&line.name)
        .bind(line.link)
        .fetch_optional(&mut *db)
        .await?;
        if let (None, true, Some(name)) = (ingredient_id, line.link, &line.name) {
            ingredient_id = Some(ingredients::insert_named(&mut *db, Some(name), viewer).await?);
        }
    }
    let linked = sub_recipe_id.is_some() || ingredient_id.is_some();
    let (_, base) = unit_info(line.entered_unit.as_deref());
    sqlx::query(
        "INSERT INTO recipe_lines (recipe_id, ingredient_id, sub_recipe_id, free_text, group_label,
             sort_order, prep_note, optional, qty_mode, qty_min, qty_max, entered_unit,
             display_override)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)",
    )
    .bind(recipe_id)
    .bind(ingredient_id)
    .bind(sub_recipe_id)
    .bind(line.name.as_ref().filter(|_| !linked))
    .bind(&line.group_label)
    .bind(order)
    .bind(&line.prep_note)
    .bind(line.optional)
    .bind(line.qty_mode)
    .bind(line.qty_min.map(|q| q * base))
    .bind(line.qty_max.map(|q| q * base))
    .bind(&line.entered_unit)
    .bind(line.display_override)
    .execute(db)
    .await?;
    Ok(())
}

/// The title of a direct sub-recipe that leads back to this recipe, if any.
async fn cycle(db: &mut PgConnection, id: i32) -> sqlx::Result<Option<Option<String>>> {
    sqlx::query_scalar(
        "WITH RECURSIVE uses (first, id) AS (
             SELECT sub_recipe_id, sub_recipe_id FROM recipe_lines
             WHERE recipe_id = $1 AND sub_recipe_id IS NOT NULL
             UNION
             SELECT uses.first, l.sub_recipe_id FROM uses
             JOIN recipe_lines l ON l.recipe_id = uses.id WHERE l.sub_recipe_id IS NOT NULL
         )
         SELECT r.title FROM uses JOIN recipes r ON r.id = uses.first WHERE uses.id = $1 LIMIT 1",
    )
    .bind(id)
    .fetch_optional(db)
    .await
}

pub async fn set_rating(pool: &PgPool, id: i32, rating: Option<i32>) -> sqlx::Result<()> {
    sqlx::query("UPDATE recipes SET rating = $2 WHERE id = $1 RETURNING id")
        .bind(id)
        .bind(rating)
        .fetch_one(pool)
        .await?;
    Ok(())
}

pub async fn set_favorite(pool: &PgPool, id: i32, favorite: bool) -> sqlx::Result<()> {
    sqlx::query("UPDATE recipes SET is_favorite = $2 WHERE id = $1 RETURNING id")
        .bind(id)
        .bind(favorite)
        .fetch_one(pool)
        .await?;
    Ok(())
}

/// Recipes that include it keep its title as text. Returns its photos' files.
pub async fn delete(pool: &PgPool, id: i32) -> sqlx::Result<Vec<String>> {
    let mut tx = pool.begin().await?;
    sqlx::query(
        "UPDATE recipe_lines l SET sub_recipe_id = NULL, free_text = r.title
         FROM recipes r WHERE r.id = $1 AND l.sub_recipe_id = r.id",
    )
    .bind(id)
    .execute(&mut *tx)
    .await?;
    let unused_files = images::set(&mut tx, id, &[]).await?;
    sqlx::query("DELETE FROM recipes WHERE id = $1 RETURNING id")
        .bind(id)
        .fetch_one(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(unused_files)
}
