use axum::http::{Method, StatusCode};
use recipe_manager::db::ingredients::{Seed, seed, starter_seeds};
use serde_json::{Value, json};
use sqlx::PgPool;

use crate::call;

const URI: &str = "/api/ingredients";

async fn create(pool: &PgPool, input: Value) -> Value {
    let (status, saved) = call(pool, Method::POST, URI, input).await;
    assert_eq!(status, StatusCode::CREATED, "{saved}");
    saved
}

async fn list(pool: &PgPool) -> Vec<Value> {
    let (status, all) = call(pool, Method::GET, URI, Value::Null).await;
    assert_eq!(status, StatusCode::OK);
    all.as_array().unwrap().clone()
}

fn butter_seed() -> Seed {
    Seed {
        key: "butter".into(),
        name: "Butter".into(),
        aliases: vec![],
        category: "Dairy".into(),
        density_g_per_ml: Some(0.96),
        each_weight_g: None,
        is_liquid: false,
        notes: "Source".into(),
    }
}

#[sqlx::test]
async fn an_empty_ingredient_saves(pool: PgPool) {
    let saved = create(&pool, json!({})).await;
    assert_eq!(saved["name"], Value::Null);
    create(&pool, json!({ "name": "  " })).await; // two unnamed ones do not clash
    assert_eq!(list(&pool).await.len(), 2);
}

#[sqlx::test]
async fn what_i_create_is_verified_and_priced(pool: PgPool) {
    let input = json!({
        "name": " Flour ", "aliases": ["plain flour", " "],
        "price": 5, "price_per_amount": 2, "price_per_unit": "kg",
    });
    let saved = create(&pool, input).await;
    assert_eq!(saved["name"], "Flour");
    assert_eq!(saved["aliases"], json!(["plain flour"]));
    assert_eq!(saved["verified"], true);
    assert_eq!(saved["price_per_base"], 0.0025);
}

#[sqlx::test]
async fn names_are_unique_ignoring_case(pool: PgPool) {
    create(&pool, json!({ "name": "Butter" })).await;
    let other = create(&pool, json!({ "name": "Ghee" })).await;
    let taken = json!({ "name": "butter" });
    let message = json!({ "message": "You already have an ingredient called butter" });

    let reply = call(&pool, Method::POST, URI, taken.clone()).await;
    assert_eq!(reply, (StatusCode::CONFLICT, message.clone()));
    let uri = format!("{URI}/{}", other["id"]);
    let reply = call(&pool, Method::PUT, &uri, taken).await;
    assert_eq!(reply, (StatusCode::CONFLICT, message));
}

#[sqlx::test]
async fn negative_numbers_are_rejected(pool: PgPool) {
    let (status, reply) = call(&pool, Method::POST, URI, json!({ "price": -1 })).await;
    assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(reply["message"], "Price cannot be negative");
}

#[sqlx::test]
async fn only_verifying_verifies(pool: PgPool) {
    seed(&pool, &[butter_seed()]).await.unwrap();
    let before = list(&pool).await.remove(0);
    assert_eq!(before["verified"], false);
    let uri = format!("{URI}/{}", before["id"]);

    let edit = json!({ "name": "Butter", "price": 4, "price_per_unit": "lb" });
    let (_, edited) = call(&pool, Method::PUT, &uri, edit.clone()).await;
    assert_eq!(edited["verified"], false);
    assert_eq!(
        edited["category"],
        Value::Null,
        "saving replaces every field"
    );

    let (_, saved) = call(
        &pool,
        Method::PUT,
        &format!("{uri}?verify=true"),
        edit.clone(),
    )
    .await;
    assert_eq!(saved["verified"], true);
    let (_, saved) = call(&pool, Method::PUT, &uri, edit).await;
    assert_eq!(saved["verified"], true, "a later edit keeps it verified");
}

#[sqlx::test]
async fn the_verify_action_changes_nothing_else(pool: PgPool) {
    seed(&pool, &[butter_seed()]).await.unwrap();
    let mut expected = list(&pool).await.remove(0);
    let uri = format!("{URI}/{}/verify", expected["id"]);
    let (status, verified) = call(&pool, Method::POST, &uri, Value::Null).await;
    assert_eq!(status, StatusCode::OK);
    expected["verified"] = true.into();
    assert_eq!(verified, expected);
}

#[sqlx::test]
async fn verifying_can_be_undone(pool: PgPool) {
    let saved = create(&pool, json!({ "name": "Flour" })).await;
    let uri = format!("{URI}/{}/unverify", saved["id"]);
    let (status, undone) = call(&pool, Method::POST, &uri, Value::Null).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(undone["verified"], false);
}

#[sqlx::test]
async fn missing_ingredients_are_404s(pool: PgPool) {
    for (method, uri) in [
        (Method::PUT, "/api/ingredients/99"),
        (Method::DELETE, "/api/ingredients/99"),
        (Method::POST, "/api/ingredients/99/verify"),
        (Method::POST, "/api/ingredients/99/unverify"),
        (Method::PUT, "/api/ingredients/99/price"),
    ] {
        let (status, _) = call(&pool, method, uri, json!({})).await;
        assert_eq!(status, StatusCode::NOT_FOUND);
    }
}

#[sqlx::test]
async fn seeding_again_never_overwrites_or_restores(pool: PgPool) {
    let seeds = starter_seeds();
    seed(&pool, &seeds).await.unwrap();
    let all = list(&pool).await;
    assert_eq!(all.len(), seeds.len());
    assert!(all.iter().all(|i| i["verified"] == false));

    let edited = format!("{URI}/{}", all[0]["id"]);
    call(&pool, Method::PUT, &edited, json!({ "name": "Mine" })).await;
    let deleted = format!("{URI}/{}", all[1]["id"]);
    let (status, _) = call(&pool, Method::DELETE, &deleted, Value::Null).await;
    assert_eq!(status, StatusCode::NO_CONTENT);

    seed(&pool, &seeds).await.unwrap();
    let after = list(&pool).await;
    assert_eq!(after.len(), seeds.len() - 1);
    assert!(after.iter().any(|i| i["name"] == "Mine"));
}

#[sqlx::test]
async fn a_seed_does_not_clash_with_my_own(pool: PgPool) {
    create(&pool, json!({ "name": "butter", "price": 4 })).await;
    seed(&pool, &[butter_seed()]).await.unwrap();
    let all = list(&pool).await;
    assert_eq!(all.len(), 1);
    assert_eq!(all[0]["price"], 4.0);
}

#[sqlx::test]
async fn merging_moves_recipes_and_fills_gaps(pool: PgPool) {
    let keep = create(
        &pool,
        json!({ "name": "Scallion", "aliases": ["green onion"] }),
    )
    .await;
    let old = create(
        &pool,
        json!({ "name": "Spring onion", "aliases": ["salad onion"], "density_g_per_ml": 0.4,
            "price": 1, "price_per_unit": "each" }),
    )
    .await;
    let recipe = json!({ "lines": [{ "ingredient_id": old["id"], "qty_min": 1 }] });
    let (_, recipe) = call(&pool, Method::POST, "/api/recipes", recipe).await;
    let uri = format!("{URI}/{}/merge/{}", old["id"], keep["id"]);
    let (status, kept) = call(&pool, Method::POST, &uri, Value::Null).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(kept["name"], "Scallion");
    assert_eq!(
        kept["aliases"],
        json!(["green onion", "Spring onion", "salad onion"])
    );
    assert_eq!(kept["density_g_per_ml"], 0.4);
    assert_eq!(kept["price"], 1.0);
    assert_eq!(kept["used_in"], 1);
    let uri = format!("/api/recipes/{}", recipe["id"]);
    let (_, recipe) = call(&pool, Method::GET, &uri, Value::Null).await;
    assert_eq!(recipe["lines"][0]["name"], "Scallion");

    let uri = format!("{URI}/{0}/merge/{0}", keep["id"]);
    let (status, _) = call(&pool, Method::POST, &uri, Value::Null).await;
    assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
}
