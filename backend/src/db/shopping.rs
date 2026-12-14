use serde::Deserialize;
use sqlx::{FromRow, PgConnection, PgPool};
use ts_rs::TS;

#[derive(Clone, Debug, Default, FromRow)]
pub struct Row {
    pub id: i32,
    pub ingredient_id: Option<i32>,
    pub name: Option<String>,
    pub recipe_title: Option<String>,
    pub qty_min: Option<f64>,
    pub qty_max: Option<f64>,
    pub entered_unit: Option<String>,
    pub checked: Option<bool>,
    /// Only known while a recipe is being added.
    #[sqlx(skip)]
    pub optional: bool,
}

/// Something typed straight onto the list. Amounts are in `entered_unit`.
#[derive(Default, Deserialize, TS)]
#[serde(default)]
#[ts(export, optional_fields = nullable)]
pub struct ShoppingInput {
    pub ingredient_id: Option<i32>,
    pub name: Option<String>,
    pub qty_min: Option<f64>,
    pub qty_max: Option<f64>,
    pub entered_unit: Option<String>,
}

pub async fn list(pool: &PgPool) -> sqlx::Result<Vec<Row>> {
    sqlx::query_as("SELECT * FROM shopping_items ORDER BY id")
        .fetch_all(pool)
        .await
}

pub async fn add(db: &mut PgConnection, rows: &[Row]) -> sqlx::Result<()> {
    for row in rows {
        sqlx::query(
            "INSERT INTO shopping_items
                 (ingredient_id, name, recipe_title, qty_min, qty_max, entered_unit)
             VALUES ($1, $2, $3, $4, $5, $6)",
        )
        .bind(row.ingredient_id)
        .bind(&row.name)
        .bind(&row.recipe_title)
        .bind(row.qty_min)
        .bind(row.qty_max)
        .bind(&row.entered_unit)
        .execute(&mut *db)
        .await?;
    }
    Ok(())
}

pub async fn set_checked(pool: &PgPool, ids: &[i32], checked: bool) -> sqlx::Result<()> {
    sqlx::query("UPDATE shopping_items SET checked = $2 WHERE id = ANY($1)")
        .bind(ids)
        .bind(checked)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn remove(pool: &PgPool, ids: &[i32]) -> sqlx::Result<()> {
    sqlx::query("DELETE FROM shopping_items WHERE id = ANY($1)")
        .bind(ids)
        .execute(pool)
        .await?;
    Ok(())
}
