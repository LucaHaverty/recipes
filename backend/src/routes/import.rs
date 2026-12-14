use axum::{Json, Router, extract::State, routing::post};
use serde::Deserialize;
use sqlx::PgPool;

use crate::{
    db::images::{self, Image},
    domain::import::{ImportedRecipe, read_page},
    shared::{
        error::{ApiError, ApiResult},
        fetch::fetch,
        photos::Photos,
        state::AppState,
    },
};

const MAX_PAGE: usize = 10 * 1024 * 1024;
const MAX_PHOTO: usize = 20 * 1024 * 1024;

pub fn router() -> Router<AppState> {
    Router::new().route("/", post(import))
}

#[derive(Deserialize)]
struct Address {
    url: String,
}

/// Reads a recipe from another site for the user to review. Saves nothing but the photo, which is
/// cleaned up if no recipe is saved with it.
async fn import(
    State(pool): State<PgPool>,
    State(photos): State<Photos>,
    Json(Address { url }): Json<Address>,
) -> ApiResult<Json<ImportedRecipe>> {
    let page = fetch(url.trim(), MAX_PAGE).await?;
    let Some((mut recipe, photo)) = read_page(&String::from_utf8_lossy(&page)) else {
        return Err(ApiError::Invalid(
            "That page does not describe its recipe in a way this can read. \
             Paste the ingredients and steps instead."
                .into(),
        ));
    };
    if let Some(address) = photo {
        // A recipe without its photo is still worth having.
        match save_photo(&pool, &photos, &address).await {
            Ok(image) => recipe.image = Some(image),
            Err(e) => tracing::info!("imported without its photo: {e}"),
        }
    }
    Ok(Json(recipe))
}

async fn save_photo(pool: &PgPool, photos: &Photos, address: &str) -> ApiResult<Image> {
    let bytes = fetch(address, MAX_PHOTO).await?;
    let (full, thumb) = photos.save(bytes).await?;
    Ok(images::create(pool, &full, &thumb).await?)
}
