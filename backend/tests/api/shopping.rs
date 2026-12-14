use axum::http::Method;
use serde_json::{Value, json};
use sqlx::PgPool;

use crate::ok;

const URI: &str = "/api/shopping";

async fn list(pool: &PgPool) -> Value {
    ok(pool, Method::GET, URI, Value::Null).await
}

async fn ingredient(pool: &PgPool, ingredient: Value) -> Value {
    ok(pool, Method::POST, "/api/ingredients", ingredient).await["id"].clone()
}

async fn recipe(pool: &PgPool, recipe: Value) -> Value {
    ok(pool, Method::POST, "/api/recipes", recipe).await["id"].clone()
}

async fn add(pool: &PgPool, recipe: &Value, scale: f64) {
    let uri = format!("{URI}/recipes/{recipe}");
    ok(pool, Method::POST, &uri, json!({ "scale": scale })).await;
}

#[sqlx::test]
async fn the_same_ingredient_adds_up_across_recipes_and_units(pool: PgPool) {
    let flour = ingredient(
        &pool,
        json!({ "name": "Flour", "density_g_per_ml": 0.5, "category": "Baking" }),
    )
    .await;
    let garlic = ingredient(&pool, json!({ "name": "Garlic" })).await;
    let bread = recipe(
        &pool,
        json!({ "title": "Bread", "lines": [
            { "ingredient_id": flour, "qty_min": 500, "entered_unit": "g" },
            { "ingredient_id": garlic, "qty_min": 2, "entered_unit": "clove" },
        ] }),
    )
    .await;
    let cake = recipe(
        &pool,
        json!({ "title": "Cake", "lines": [
            { "ingredient_id": flour, "qty_min": 1, "qty_max": 2, "entered_unit": "cup" },
            { "ingredient_id": garlic, "qty_min": 10, "entered_unit": "g" },
        ] }),
    )
    .await;
    add(&pool, &bread, 2.0).await;
    add(&pool, &cake, 1.0).await;

    let items = list(&pool).await;
    assert_eq!(items.as_array().unwrap().len(), 2);
    assert_eq!(items[0]["name"], "Flour");
    assert_eq!(items[0]["category"], "Baking");
    assert_eq!(items[0]["recipes"], json!(["Bread", "Cake"]));
    let expected = json!([{ "kind": "weight", "min": 1120.0, "max": 1240.0, "entered_unit": "g" }]);
    assert_eq!(items[0]["amounts"], expected);
    let amounts = items[1]["amounts"].as_array().unwrap();
    assert_eq!(amounts.len(), 2, "cloves and grams cannot be added up");
}

#[sqlx::test]
async fn sub_recipes_are_broken_down(pool: PgPool) {
    let dough = recipe(
        &pool,
        json!({ "title": "Dough", "yield_amount": 1, "yield_unit": "kg",
            "lines": [{ "name": "Flour", "link": true, "qty_min": 600, "entered_unit": "g" }] }),
    )
    .await;
    let sauce = recipe(&pool, json!({ "title": "Sauce" })).await;
    let pizza = recipe(
        &pool,
        json!({ "title": "Pizza", "lines": [
            { "sub_recipe_id": dough, "qty_min": 500, "entered_unit": "g" },
            { "sub_recipe_id": sauce, "qty_min": 1, "entered_unit": "cup" },
            { "name": "Ice" },
            {},
        ] }),
    )
    .await;
    add(&pool, &pizza, 1.0).await;
    let items = list(&pool).await;
    assert_eq!(items[0]["name"], "Flour");
    assert_eq!(items[0]["amounts"][0]["min"], 300.0);
    assert_eq!(items[0]["recipes"], json!(["Pizza"]));
    assert_eq!(
        items[1]["name"], "Sauce",
        "no yield, so it cannot be broken down"
    );
    assert_eq!(items[2]["name"], "Ice");
    assert_eq!(items.as_array().unwrap().len(), 3);
}

#[sqlx::test]
async fn checking_off_and_needing_more_later(pool: PgPool) {
    let milk = json!({ "name": "Milk", "qty_min": 1, "entered_unit": "l" });
    ok(&pool, Method::POST, URI, milk.clone()).await;
    let ids = list(&pool).await[0]["ids"].clone();
    let checked = json!({ "ids": ids, "checked": true });
    ok(&pool, Method::PUT, &format!("{URI}/checked"), checked).await;

    ok(&pool, Method::POST, URI, json!({ "name": "milk" })).await;
    let items = list(&pool).await;
    assert_eq!(items[0]["checked"], true);
    assert_eq!(items[1]["checked"], false);
    assert_eq!(items[1]["amounts"], json!([]));

    ok(
        &pool,
        Method::POST,
        &format!("{URI}/remove"),
        json!({ "ids": ids }),
    )
    .await;
    assert_eq!(list(&pool).await.as_array().unwrap().len(), 1);
}

#[sqlx::test]
async fn items_not_sold_at_the_store_are_marked(pool: PgPool) {
    let id = ingredient(&pool, json!({ "name": "Saffron", "unavailable": true })).await;
    ok(&pool, Method::POST, URI, json!({ "ingredient_id": id })).await;
    assert_eq!(list(&pool).await[0]["unavailable"], true);
}

#[sqlx::test]
async fn choosing_what_a_recipe_adds(pool: PgPool) {
    let salt = ingredient(&pool, json!({ "name": "Salt", "staple": true })).await;
    let herbs = recipe(
        &pool,
        json!({ "title": "Herbs", "yield_amount": 1, "yield_unit": "cup",
            "lines": [{ "name": "Basil", "qty_min": 10, "entered_unit": "g" }] }),
    )
    .await;
    let soup = recipe(
        &pool,
        json!({ "title": "Soup", "lines": [
            { "name": "Stock", "qty_min": 1, "entered_unit": "l" },
            { "name": "Cream", "qty_min": 1, "entered_unit": "cup" },
            { "name": "cream", "qty_min": 2, "entered_unit": "cup", "optional": true },
            { "ingredient_id": salt, "qty_min": 1, "entered_unit": "tsp" },
            { "sub_recipe_id": herbs, "qty_min": 1, "entered_unit": "cup", "optional": true },
        ] }),
    )
    .await;
    let uri = format!("{URI}/recipes/{soup}");
    let choices = ok(&pool, Method::GET, &format!("{uri}?scale=2"), Value::Null).await;
    let found: Vec<_> = choices
        .as_array()
        .unwrap()
        .iter()
        .map(|c| {
            json!([
                c["name"],
                c["amounts"][0]["min"],
                c["optional"],
                c["staple"]
            ])
        })
        .collect();
    assert_eq!(
        json!(found),
        json!([
            ["Stock", 2000.0, false, false],
            ["Cream", 480.0, false, false],
            ["Salt", 10.0, false, true],
            ["cream", 960.0, true, false],
            ["Basil", 20.0, true, false],
        ])
    );
    assert_eq!(list(&pool).await, json!([]), "looking adds nothing");

    let leave_out = json!([
        { "ingredient_id": null, "name": "Cream", "optional": true },
        { "ingredient_id": salt, "name": "Salt", "optional": false },
    ]);
    let body = json!({ "scale": 2, "leave_out": leave_out });
    ok(&pool, Method::POST, &uri, body).await;
    let items = list(&pool).await;
    let names: Vec<_> = items
        .as_array()
        .unwrap()
        .iter()
        .map(|i| &i["name"])
        .collect();
    assert_eq!(names, ["Stock", "Cream", "Basil"]);
    assert_eq!(items[1]["amounts"][0]["min"], 480.0);
}
