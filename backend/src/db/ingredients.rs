use serde::{Deserialize, Serialize};
use sqlx::{FromRow, PgConnection, PgPool, types::Json};
use ts_rs::TS;

use crate::{
    domain::units::{Unit, UnitSystem, price_per_base},
    shared::viewer::Viewer,
};

/// An ingredient with its price at the selected store.
#[derive(Clone, Debug, Serialize, FromRow, TS)]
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
    /// Shown in ml rather than grams when reading in metric.
    pub is_liquid: Option<bool>,
    pub default_unit_system: Option<UnitSystem>,
    pub default_unit: Option<Unit>,
    /// Usually at home already.
    pub staple: Option<bool>,
    pub verified: Option<bool>,
    /// The store the next four fields belong to.
    pub store_id: Option<i32>,
    pub price: Option<f64>,
    pub price_per_amount: Option<f64>,
    pub price_per_unit: Option<Unit>,
    /// Derived: price per g, ml or item.
    pub price_per_base: Option<f64>,
    /// The selected store does not sell it.
    pub unavailable: Option<bool>,
    /// The account that added it.
    pub created_by: Option<i32>,
    /// How many recipes have it as an ingredient.
    #[ts(type = "number")]
    pub used_in: i64,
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
    pub is_liquid: Option<bool>,
    pub default_unit_system: Option<UnitSystem>,
    pub default_unit: Option<Unit>,
    pub staple: Option<bool>,
    #[serde(flatten)]
    #[ts(flatten)]
    pub price: PriceInput,
}

/// One ingredient's price at one store.
#[derive(Default, Deserialize, TS)]
#[serde(default)]
#[ts(export, optional_fields = nullable)]
pub struct PriceInput {
    /// The store the user was looking at. Without one, the selected store.
    pub store_id: Option<i32>,
    pub price: Option<f64>,
    pub price_per_amount: Option<f64>,
    pub price_per_unit: Option<Unit>,
    pub unavailable: Option<bool>,
}

/// `SELECT` for `Ingredient`, with whatever follows the joins.
macro_rules! select {
    ($rest:literal) => {
        concat!(
            "SELECT i.*, s.id AS store_id, p.price, p.price_per_amount, p.price_per_unit,
                 p.price_per_base, p.unavailable,
                 (SELECT count(DISTINCT recipe_id) FROM recipe_lines WHERE ingredient_id = i.id)
                     AS used_in
             FROM ingredients i
             LEFT JOIN stores s
                 ON to_jsonb(s.id) = (SELECT value FROM settings WHERE key = 'store_id')
             LEFT JOIN ingredient_prices p ON p.ingredient_id = i.id AND p.store_id = s.id ",
            $rest
        )
    };
}

pub async fn list(pool: &PgPool) -> sqlx::Result<Vec<Ingredient>> {
    sqlx::query_as(select!("ORDER BY lower(i.name) NULLS FIRST, i.id"))
        .fetch_all(pool)
        .await
}

pub async fn get(db: &mut PgConnection, id: i32) -> sqlx::Result<Ingredient> {
    sqlx::query_as(select!("WHERE i.id = $1"))
        .bind(id)
        .fetch_one(db)
        .await
}

pub async fn create(
    pool: &PgPool,
    input: &IngredientInput,
    viewer: &Viewer,
) -> sqlx::Result<Ingredient> {
    let mut tx = pool.begin().await?;
    let id = insert_named(&mut tx, None, viewer).await?;
    write(&mut tx, id, input).await?;
    set_price(&mut tx, id, &input.price).await?;
    let saved = get(&mut tx, id).await?;
    tx.commit().await?;
    Ok(saved)
}

/// A new ingredient with only a name. What an admin types in counts as verified.
pub async fn insert_named(
    db: &mut PgConnection,
    name: Option<&str>,
    viewer: &Viewer,
) -> sqlx::Result<i32> {
    sqlx::query_scalar(
        "INSERT INTO ingredients (name, verified, verified_at, source, created_by)
         VALUES ($1, $2, CASE WHEN $2 THEN now() END, 'user', $3) RETURNING id",
    )
    .bind(name)
    .bind(viewer.is_admin())
    .bind(viewer.id())
    .fetch_one(db)
    .await
}

/// Leaves `verified` alone unless `verify` is set. A change by anybody but an admin undoes it, as
/// what was checked is no longer what is there.
pub async fn update(
    pool: &PgPool,
    id: i32,
    input: &IngredientInput,
    verify: bool,
    viewer: &Viewer,
) -> sqlx::Result<Ingredient> {
    let mut tx = pool.begin().await?;
    write(&mut tx, id, input).await?;
    set_price(&mut tx, id, &input.price).await?;
    if verify || !viewer.is_admin() {
        set_verified(&mut tx, id, verify).await?;
    }
    let saved = get(&mut tx, id).await?;
    tx.commit().await?;
    Ok(saved)
}

async fn write(db: &mut PgConnection, id: i32, input: &IngredientInput) -> sqlx::Result<()> {
    // RETURNING makes a missing row an error instead of a silent no-op.
    sqlx::query(
        "UPDATE ingredients SET
             name = $1, aliases = $2, category = $3, notes = $4, density_g_per_ml = $5,
             each_weight_g = $6, is_liquid = $7, default_unit_system = $8, default_unit = $9,
             staple = $10, updated_at = now()
         WHERE id = $11 RETURNING id",
    )
    .bind(&input.name)
    .bind(input.aliases.as_ref().map(Json))
    .bind(&input.category)
    .bind(&input.notes)
    .bind(input.density_g_per_ml)
    .bind(input.each_weight_g)
    .bind(input.is_liquid)
    .bind(input.default_unit_system)
    .bind(input.default_unit)
    .bind(input.staple)
    .bind(id)
    .fetch_one(db)
    .await?;
    Ok(())
}

/// Does nothing when no store is given or selected.
pub async fn set_price(db: &mut PgConnection, id: i32, input: &PriceInput) -> sqlx::Result<()> {
    sqlx::query(
        "INSERT INTO ingredient_prices (ingredient_id, store_id, price, price_per_amount,
             price_per_unit, price_per_base, unavailable)
         SELECT $1, s.id, $3, $4, $5, $6, $7 FROM stores s
         WHERE to_jsonb(s.id) = coalesce(
             to_jsonb($2::integer), (SELECT value FROM settings WHERE key = 'store_id'))
         ON CONFLICT (ingredient_id, store_id) DO UPDATE SET
             price = excluded.price, price_per_amount = excluded.price_per_amount,
             price_per_unit = excluded.price_per_unit, price_per_base = excluded.price_per_base,
             unavailable = excluded.unavailable, updated_at = now()",
    )
    .bind(id)
    .bind(input.store_id)
    .bind(input.price)
    .bind(input.price_per_amount)
    .bind(input.price_per_unit)
    .bind(price_per_base(
        input.price,
        input.price_per_amount,
        input.price_per_unit,
    ))
    .bind(input.unavailable)
    .execute(db)
    .await?;
    Ok(())
}

pub async fn set_verified(db: &mut PgConnection, id: i32, verified: bool) -> sqlx::Result<()> {
    sqlx::query(
        "UPDATE ingredients SET verified = $2, verified_at = CASE WHEN $2 THEN now() END
         WHERE id = $1 RETURNING id",
    )
    .bind(id)
    .bind(verified)
    .fetch_one(db)
    .await?;
    Ok(())
}

/// Recipes that use it keep its name as text. Returns false when there was nothing to delete.
pub async fn delete(pool: &PgPool, id: i32) -> sqlx::Result<bool> {
    let mut tx = pool.begin().await?;
    sqlx::query(
        "UPDATE recipe_lines l SET ingredient_id = NULL, free_text = i.name
         FROM ingredients i WHERE i.id = $1 AND l.ingredient_id = i.id",
    )
    .bind(id)
    .execute(&mut *tx)
    .await?;
    let done = sqlx::query("DELETE FROM ingredients WHERE id = $1")
        .bind(id)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(done.rows_affected() > 0)
}

/// Moves everything that uses `id` over to `into`, fills what `into` is missing, and keeps the old
/// name as another name for it.
pub async fn merge(pool: &PgPool, id: i32, into: i32) -> sqlx::Result<Ingredient> {
    let mut tx = pool.begin().await?;
    for sql in [
        "UPDATE recipe_lines SET ingredient_id = $2 WHERE ingredient_id = $1",
        "UPDATE shopping_items SET ingredient_id = $2 WHERE ingredient_id = $1",
        // A price the kept ingredient already has wins.
        "DELETE FROM ingredient_prices kept USING ingredient_prices old
         WHERE kept.ingredient_id = $2 AND old.ingredient_id = $1 AND old.store_id = kept.store_id
             AND kept.price IS NULL AND kept.unavailable IS NOT TRUE",
        "INSERT INTO ingredient_prices
         SELECT $2, store_id, price, price_per_amount, price_per_unit, price_per_base, unavailable,
             updated_at
         FROM ingredient_prices WHERE ingredient_id = $1 ON CONFLICT DO NOTHING",
        "UPDATE ingredients kept SET
             aliases = coalesce(kept.aliases, '[]') || jsonb_strip_nulls(jsonb_build_array(old.name))
                 || coalesce(old.aliases, '[]'),
             category = coalesce(kept.category, old.category),
             notes = coalesce(kept.notes, old.notes),
             density_g_per_ml = coalesce(kept.density_g_per_ml, old.density_g_per_ml),
             each_weight_g = coalesce(kept.each_weight_g, old.each_weight_g),
             is_liquid = coalesce(kept.is_liquid, old.is_liquid),
             staple = coalesce(kept.staple, old.staple),
             updated_at = now()
         FROM ingredients old WHERE kept.id = $2 AND old.id = $1",
    ] {
        sqlx::query(sql).bind(id).bind(into).execute(&mut *tx).await?;
    }
    sqlx::query("DELETE FROM ingredients WHERE id = $1 RETURNING id")
        .bind(id)
        .fetch_one(&mut *tx)
        .await?;
    let kept = get(&mut tx, into).await?;
    tx.commit().await?;
    Ok(kept)
}

#[derive(Deserialize)]
pub struct Seed {
    pub key: String,
    pub name: String,
    pub aliases: Vec<String>,
    pub category: String,
    pub density_g_per_ml: Option<f64>,
    pub each_weight_g: Option<f64>,
    pub is_liquid: bool,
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
                 each_weight_g, is_liquid, notes, verified, source)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, false, 'seed')
             ON CONFLICT DO NOTHING",
        )
        .bind(&seed.key)
        .bind(&seed.name)
        .bind(Json(&seed.aliases))
        .bind(&seed.category)
        .bind(seed.density_g_per_ml)
        .bind(seed.each_weight_g)
        .bind(seed.is_liquid)
        .bind(&seed.notes)
        .execute(&mut *tx)
        .await?;
    }
    tx.commit().await
}
