use serde::{Deserialize, Serialize};
use sqlx::{FromRow, PgPool, types::Json};
use ts_rs::TS;

use crate::domain::units::{Unit, UnitSystem, price_per_base};

#[derive(Serialize, FromRow, TS)]
#[ts(export)]
pub struct Ingredient {
    pub id: i32,
    pub name: Option<String>,
    #[sqlx(json(nullable))]
    pub aliases: Option<Vec<String>>,
    pub category: Option<String>,
    pub notes: Option<String>,
    pub density_g_per_ml: Option<f64>,
    pub each_weight_g: Option<f64>,
    pub default_unit_system: Option<UnitSystem>,
    pub default_unit: Option<Unit>,
    pub price: Option<f64>,
    pub price_per_amount: Option<f64>,
    pub price_per_unit: Option<Unit>,
    /// Derived: price per g, ml or item.
    pub price_per_base: Option<f64>,
    pub verified: Option<bool>,
}

/// What the user can edit. Saving replaces every field, so anything left out is cleared.
#[derive(Default, Deserialize, TS)]
#[serde(default)]
#[ts(export, optional_fields = nullable)]
pub struct IngredientInput {
    pub name: Option<String>,
    pub aliases: Option<Vec<String>>,
    pub category: Option<String>,
    pub notes: Option<String>,
    pub density_g_per_ml: Option<f64>,
    pub each_weight_g: Option<f64>,
    pub default_unit_system: Option<UnitSystem>,
    pub default_unit: Option<Unit>,
    pub price: Option<f64>,
    pub price_per_amount: Option<f64>,
    pub price_per_unit: Option<Unit>,
}

pub async fn list(pool: &PgPool) -> sqlx::Result<Vec<Ingredient>> {
    sqlx::query_as("SELECT * FROM ingredients ORDER BY lower(name) NULLS FIRST, id")
        .fetch_all(pool)
        .await
}

/// The user typed it in, so it counts as verified.
pub async fn create(pool: &PgPool, input: &IngredientInput) -> sqlx::Result<Ingredient> {
    sqlx::query_as(
        "INSERT INTO ingredients (name, aliases, category, notes, density_g_per_ml, each_weight_g,
             default_unit_system, default_unit, price, price_per_amount, price_per_unit,
             price_per_base, verified, verified_at, source)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, true, now(), 'user')
         RETURNING *",
    )
    .bind(&input.name)
    .bind(input.aliases.as_ref().map(Json))
    .bind(&input.category)
    .bind(&input.notes)
    .bind(input.density_g_per_ml)
    .bind(input.each_weight_g)
    .bind(input.default_unit_system)
    .bind(input.default_unit)
    .bind(input.price)
    .bind(input.price_per_amount)
    .bind(input.price_per_unit)
    .bind(input.price_per_base())
    .fetch_one(pool)
    .await
}

/// Leaves `verified` alone unless `verify` is set.
pub async fn update(
    pool: &PgPool,
    id: i32,
    input: &IngredientInput,
    verify: bool,
) -> sqlx::Result<Ingredient> {
    sqlx::query_as(
        "UPDATE ingredients SET
             name = $1, aliases = $2, category = $3, notes = $4, density_g_per_ml = $5,
             each_weight_g = $6, default_unit_system = $7, default_unit = $8, price = $9,
             price_per_amount = $10, price_per_unit = $11, price_per_base = $12,
             verified = verified OR $13,
             verified_at = CASE WHEN $13 THEN now() ELSE verified_at END,
             updated_at = now()
         WHERE id = $14
         RETURNING *",
    )
    .bind(&input.name)
    .bind(input.aliases.as_ref().map(Json))
    .bind(&input.category)
    .bind(&input.notes)
    .bind(input.density_g_per_ml)
    .bind(input.each_weight_g)
    .bind(input.default_unit_system)
    .bind(input.default_unit)
    .bind(input.price)
    .bind(input.price_per_amount)
    .bind(input.price_per_unit)
    .bind(input.price_per_base())
    .bind(verify)
    .bind(id)
    .fetch_one(pool)
    .await
}

pub async fn verify(pool: &PgPool, id: i32) -> sqlx::Result<Ingredient> {
    sqlx::query_as(
        "UPDATE ingredients SET verified = true, verified_at = now() WHERE id = $1 RETURNING *",
    )
    .bind(id)
    .fetch_one(pool)
    .await
}

/// Returns false when there was nothing to delete.
pub async fn delete(pool: &PgPool, id: i32) -> sqlx::Result<bool> {
    let done = sqlx::query("DELETE FROM ingredients WHERE id = $1")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(done.rows_affected() > 0)
}

impl IngredientInput {
    fn price_per_base(&self) -> Option<f64> {
        price_per_base(self.price, self.price_per_amount, self.price_per_unit)
    }
}

#[derive(Deserialize)]
pub struct Seed {
    pub key: String,
    pub name: String,
    pub aliases: Vec<String>,
    pub category: String,
    pub density_g_per_ml: Option<f64>,
    pub each_weight_g: Option<f64>,
    pub notes: String,
}

pub fn starter_seeds() -> Vec<Seed> {
    serde_json::from_str(include_str!("../../seed/ingredients.json"))
        .expect("seed/ingredients.json is valid")
}

/// Adds seeds never offered before, unverified. Existing ingredients are never touched, and a
/// seed whose name the user already has is skipped for good.
pub async fn seed(pool: &PgPool, seeds: &[Seed]) -> sqlx::Result<()> {
    let mut tx = pool.begin().await?;
    for seed in seeds {
        let offered =
            sqlx::query("INSERT INTO seeded_ingredients VALUES ($1) ON CONFLICT DO NOTHING")
                .bind(&seed.key)
                .execute(&mut *tx)
                .await?;
        if offered.rows_affected() == 0 {
            continue;
        }
        sqlx::query(
            "INSERT INTO ingredients (seed_key, name, aliases, category, density_g_per_ml,
                 each_weight_g, notes, verified, source)
             VALUES ($1, $2, $3, $4, $5, $6, $7, false, 'seed')
             ON CONFLICT DO NOTHING",
        )
        .bind(&seed.key)
        .bind(&seed.name)
        .bind(Json(&seed.aliases))
        .bind(&seed.category)
        .bind(seed.density_g_per_ml)
        .bind(seed.each_weight_g)
        .bind(&seed.notes)
        .execute(&mut *tx)
        .await?;
    }
    tx.commit().await
}
