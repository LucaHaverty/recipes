use serde::{Deserialize, Serialize};
use sqlx::{FromRow, PgPool};
use ts_rs::TS;

#[derive(Serialize, FromRow, TS)]
#[ts(rename = "TagCount", export)]
pub struct Tag {
    pub id: i32,
    pub name: Option<String>,
    #[ts(type = "number")]
    pub used_in: i64,
}

#[derive(Deserialize)]
pub struct TagInput {
    pub name: Option<String>,
}

pub async fn list(pool: &PgPool) -> sqlx::Result<Vec<Tag>> {
    sqlx::query_as(
        "SELECT t.id, t.name, count(rt.recipe_id) AS used_in
         FROM tags t LEFT JOIN recipe_tags rt ON rt.tag_id = t.id
         GROUP BY t.id ORDER BY t.name",
    )
    .fetch_all(pool)
    .await
}

/// Renaming to a tag that already exists merges the two.
pub async fn rename(pool: &PgPool, id: i32, name: &str) -> sqlx::Result<()> {
    let mut tx = pool.begin().await?;
    let other: Option<i32> = sqlx::query_scalar("SELECT id FROM tags WHERE name = $1 AND id <> $2")
        .bind(name)
        .bind(id)
        .fetch_optional(&mut *tx)
        .await?;
    if let Some(other) = other {
        sqlx::query(
            "INSERT INTO recipe_tags SELECT recipe_id, $2 FROM recipe_tags WHERE tag_id = $1
             ON CONFLICT DO NOTHING",
        )
        .bind(id)
        .bind(other)
        .execute(&mut *tx)
        .await?;
        sqlx::query("DELETE FROM tags WHERE id = $1 RETURNING id")
            .bind(id)
            .fetch_one(&mut *tx)
            .await?;
    } else {
        sqlx::query("UPDATE tags SET name = $2 WHERE id = $1 RETURNING id")
            .bind(id)
            .bind(name)
            .fetch_one(&mut *tx)
            .await?;
    }
    tx.commit().await
}

pub async fn delete(pool: &PgPool, id: i32) -> sqlx::Result<()> {
    sqlx::query("DELETE FROM tags WHERE id = $1 RETURNING id")
        .bind(id)
        .fetch_one(pool)
        .await?;
    Ok(())
}
