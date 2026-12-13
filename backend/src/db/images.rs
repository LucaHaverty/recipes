use serde::{Deserialize, Serialize};
use sqlx::{FromRow, PgConnection, PgPool};
use ts_rs::TS;

/// A photo of a recipe. `full` and `thumb` are file names under `/api/images/files`.
#[derive(Clone, Debug, Serialize, Deserialize, FromRow, TS)]
#[ts(export)]
pub struct Image {
    pub id: i32,
    pub full: Option<String>,
    pub thumb: Option<String>,
    pub caption: Option<String>,
}

#[derive(Default, Deserialize, TS)]
#[serde(default)]
#[ts(export, optional_fields = nullable)]
pub struct ImageInput {
    pub id: i32,
    pub caption: Option<String>,
}

/// Not part of a recipe until one is saved with it.
pub async fn create(pool: &PgPool, full: &str, thumb: &str) -> sqlx::Result<Image> {
    sqlx::query_as(
        "INSERT INTO images (file_path, thumb_path) VALUES ($1, $2)
         RETURNING id, file_path AS full, thumb_path AS thumb, caption",
    )
    .bind(full)
    .bind(thumb)
    .fetch_one(pool)
    .await
}

/// Makes `images`, in order, the recipe's only photos. Returns files that are no longer needed.
pub async fn set(
    db: &mut PgConnection,
    recipe_id: i32,
    images: &[ImageInput],
) -> sqlx::Result<Vec<String>> {
    let keep: Vec<i32> = images.iter().map(|i| i.id).collect();
    let removed: Vec<(Option<String>, Option<String>)> = sqlx::query_as(
        "DELETE FROM images WHERE recipe_id = $1 AND id <> ALL($2)
         RETURNING file_path, thumb_path",
    )
    .bind(recipe_id)
    .bind(&keep)
    .fetch_all(&mut *db)
    .await?;
    for (order, image) in (0..).zip(images) {
        sqlx::query(
            "UPDATE images SET recipe_id = $1, caption = $2, sort_order = $3
             WHERE id = $4 AND (recipe_id IS NULL OR recipe_id = $1)",
        )
        .bind(recipe_id)
        .bind(&image.caption)
        .bind(order)
        .bind(image.id)
        .execute(&mut *db)
        .await?;
    }
    Ok(files(removed))
}

/// Forgets photos uploaded for a recipe that was never saved. Returns their files.
pub async fn delete_abandoned(pool: &PgPool) -> sqlx::Result<Vec<String>> {
    let removed = sqlx::query_as(
        "DELETE FROM images WHERE recipe_id IS NULL AND created_at < now() - interval '7 days'
         RETURNING file_path, thumb_path",
    )
    .fetch_all(pool)
    .await?;
    Ok(files(removed))
}

fn files(rows: Vec<(Option<String>, Option<String>)>) -> Vec<String> {
    rows.into_iter()
        .flat_map(|(full, thumb)| [full, thumb])
        .flatten()
        .collect()
}
