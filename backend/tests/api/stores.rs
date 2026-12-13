use axum::http::{Method, StatusCode};
use serde_json::{Value, json};
use sqlx::PgPool;

use crate::call;

async fn ok(pool: &PgPool, method: Method, uri: &str, json: Value) -> Value {
    let (status, reply) = call(pool, method, uri, json).await;
    assert!(status.is_success(), "{uri}: {status} {reply}");
    reply
}

async fn select(pool: &PgPool, store: &Value) {
    let change = json!({ "store_id": store["id"] });
    ok(pool, Method::PATCH, "/api/settings", change).await;
}

#[sqlx::test]
async fn pasadena_is_the_first_store_and_selected(pool: PgPool) {
    let stores = ok(&pool, Method::GET, "/api/stores", Value::Null).await;
    assert_eq!(stores.as_array().unwrap().len(), 1);
    assert_eq!(stores[0]["name"], "Pasadena");
    let settings = ok(&pool, Method::GET, "/api/settings", Value::Null).await;
    assert_eq!(settings["store_id"], stores[0]["id"]);
}

#[sqlx::test]
async fn each_store_has_its_own_prices_and_availability(pool: PgPool) {
    let pasadena = ok(&pool, Method::GET, "/api/stores", Value::Null).await[0].clone();
    let other = ok(
        &pool,
        Method::POST,
        "/api/stores",
        json!({ "name": "Costco" }),
    )
    .await;
    let input = json!({ "name": "Butter", "price": 4, "price_per_unit": "lb" });
    let butter = ok(&pool, Method::POST, "/api/ingredients", input).await;
    let first =
        || async { ok(&pool, Method::GET, "/api/ingredients", Value::Null).await[0].clone() };

    select(&pool, &other).await;
    let there = first().await;
    assert_eq!(there["store_id"], other["id"]);
    assert_eq!(there["price"], Value::Null, "no price at this store yet");

    let uri = format!("/api/ingredients/{}/price", butter["id"]);
    ok(&pool, Method::PUT, &uri, json!({ "unavailable": true })).await;
    assert_eq!(first().await["unavailable"], true);

    select(&pool, &pasadena).await;
    let here = first().await;
    assert_eq!(here["price"], 4.0);
    assert_ne!(here["unavailable"], true);
}

#[sqlx::test]
async fn a_price_goes_to_the_store_on_screen_even_if_the_selection_moved(pool: PgPool) {
    let pasadena = ok(&pool, Method::GET, "/api/stores", Value::Null).await[0].clone();
    let other = ok(
        &pool,
        Method::POST,
        "/api/stores",
        json!({ "name": "Costco" }),
    )
    .await;
    let butter = ok(
        &pool,
        Method::POST,
        "/api/ingredients",
        json!({ "name": "Butter" }),
    )
    .await;
    select(&pool, &other).await;

    let uri = format!("/api/ingredients/{}/price", butter["id"]);
    let input = json!({ "store_id": pasadena["id"], "price": 3, "price_per_unit": "lb" });
    let reply = ok(&pool, Method::PUT, &uri, input).await;
    assert_eq!(
        reply["price"],
        Value::Null,
        "the reply is for the selected store"
    );
    select(&pool, &pasadena).await;
    let all = ok(&pool, Method::GET, "/api/ingredients", Value::Null).await;
    assert_eq!(all[0]["price"], 3.0);
}

#[sqlx::test]
async fn the_store_in_use_cannot_be_deleted(pool: PgPool) {
    let pasadena = ok(&pool, Method::GET, "/api/stores", Value::Null).await[0].clone();
    let uri = format!("/api/stores/{}", pasadena["id"]);
    let (status, _) = call(&pool, Method::DELETE, &uri, Value::Null).await;
    assert_eq!(status, StatusCode::CONFLICT);

    let other = ok(
        &pool,
        Method::POST,
        "/api/stores",
        json!({ "name": "Costco" }),
    )
    .await;
    select(&pool, &other).await;
    ok(&pool, Method::DELETE, &uri, Value::Null).await;
}

#[sqlx::test]
async fn store_names_are_unique(pool: PgPool) {
    let (status, reply) = call(
        &pool,
        Method::POST,
        "/api/stores",
        json!({ "name": "pasadena" }),
    )
    .await;
    assert_eq!(status, StatusCode::CONFLICT);
    assert_eq!(reply["message"], "You already have a store called pasadena");
}

#[sqlx::test]
async fn settings_change_one_at_a_time_and_reject_nonsense(pool: PgPool) {
    let uri = "/api/settings";
    let saved = ok(
        &pool,
        Method::PATCH,
        uri,
        json!({ "unit_system": "metric" }),
    )
    .await;
    assert_eq!(saved["unit_system"], "metric");
    let read = ok(&pool, Method::GET, uri, Value::Null).await;
    assert_eq!(read, saved);

    for bad in [
        json!({ "unit_system": "furlongs" }),
        json!({ "colour": "red" }),
        json!({ "store_id": 99 }),
        json!({ "exact_digits": 0 }),
    ] {
        let (status, _) = call(&pool, Method::PATCH, uri, bad).await;
        assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
    }
    assert_eq!(ok(&pool, Method::GET, uri, Value::Null).await, saved);
}
