use serde::{Deserialize, Serialize};
use sqlx::{FromRow, PgPool};
use ts_rs::TS;

#[derive(Serialize, FromRow, TS)]
#[ts(export)]
pub struct Store {
    pub id: i32,
    pub name: Option<String>,
}

#[derive(Deserialize, TS)]
#[ts(export)]
pub struct StoreInput {
    pub name: Option<String>,
}

pub async fn list(pool: &PgPool) -> sqlx::Result<Vec<Store>> {
    sqlx::query_as("SELECT id, name FROM stores ORDER BY lower(name), id")
        .fetch_all(pool)
        .await
}

pub async fn create(pool: &PgPool, name: Option<&str>) -> sqlx::Result<Store> {
    sqlx::query_as("INSERT INTO stores (name) VALUES ($1) RETURNING id, name")
        .bind(name)
        .fetch_one(pool)
        .await
}

pub async fn rename(pool: &PgPool, id: i32, name: Option<&str>) -> sqlx::Result<Store> {
    sqlx::query_as("UPDATE stores SET name = $1 WHERE id = $2 RETURNING id, name")
        .bind(name)
        .bind(id)
        .fetch_one(pool)
        .await
}

/// Also deletes every price from that store.
pub async fn delete(pool: &PgPool, id: i32) -> sqlx::Result<bool> {
    let done = sqlx::query("DELETE FROM stores WHERE id = $1")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(done.rows_affected() > 0)
}
