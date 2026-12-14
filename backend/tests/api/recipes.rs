use axum::{
    body::Body,
    http::{Method, Request, StatusCode},
};
use serde_json::{Value, json};
use sqlx::PgPool;

use crate::{body, call, get, ok, send};

const URI: &str = "/api/recipes";

async fn create(pool: &PgPool, recipe: Value) -> Value {
    ok(pool, Method::POST, URI, recipe).await
}

async fn read(pool: &PgPool, recipe: &Value) -> Value {
    let uri = format!("{URI}/{}", recipe["id"]);
    ok(pool, Method::GET, &uri, Value::Null).await
}

async fn ingredient(pool: &PgPool, ingredient: Value) -> Value {
    ok(pool, Method::POST, "/api/ingredients", ingredient).await["id"].clone()
}

fn messages(cost: &Value) -> Vec<&str> {
    let issues = cost["issues"].as_array().unwrap().iter();
    issues.map(|i| i["message"].as_str().unwrap()).collect()
}

fn close(value: &Value, expected: f64) {
    let value = value.as_f64().unwrap();
    assert!((value - expected).abs() < 1e-6, "{value} is not {expected}");
}

#[sqlx::test]
async fn an_empty_recipe_saves(pool: PgPool) {
    let saved = create(&pool, json!({ "lines": [{}], "steps": [{}] })).await;
    assert_eq!(saved["title"], Value::Null);
    assert_eq!(saved["lines"].as_array().unwrap().len(), 1);
    assert_eq!(saved["cost"]["incomplete"], false);
}

#[sqlx::test]
async fn a_recipe_comes_back_as_it_was_saved(pool: PgPool) {
    let recipe = json!({
        "title": " Garlic bread ", "source": "", "servings": 4, "servings_unit": "slices",
        "yield_amount": 2, "yield_unit": "lb", "active_minutes": 10, "passive_minutes": 20,
        "tags": ["Side", "side ", "quick"],
        "lines": [
            { "name": "Butter", "link": true, "qty_mode": "range", "qty_min": 1, "qty_max": 2,
              "entered_unit": "tbsp", "prep_note": "soft", "group_label": "Spread",
              "display_override": "g" },
            { "name": "Garlic", "link": true, "qty_mode": "exact", "qty_min": 3,
              "entered_unit": "clove", "optional": true },
            { "name": "Ice" },
        ],
        "steps": [{ "text": "Bake", "timer_minutes": 12.5, "is_passive": true }],
    });
    let saved = create(&pool, recipe).await;
    assert_eq!(saved, read(&pool, &saved).await);
    assert_eq!(saved["title"], "Garlic bread");
    assert_eq!(saved["source"], Value::Null);
    assert_eq!(saved["tags"], json!(["quick", "side"]));
    assert_eq!(saved["yield_kind"], "weight");
    close(&saved["yield_qty"], 907.18474);
    let lines = &saved["lines"];
    assert_eq!(lines[0]["qty_min"], 15.0);
    assert_eq!(lines[0]["qty_max"], 30.0);
    assert_eq!(lines[0]["entered_unit"], "tbsp");
    assert_eq!(lines[0]["display_override"], "g");
    assert_eq!(lines[0]["name"], "Butter");
    assert_eq!(lines[1]["qty_min"], 3.0);
    assert_eq!(lines[2]["free_text"], "Ice");
    assert_eq!(lines[2]["ingredient_id"], Value::Null);
    assert_eq!(saved["steps"][0]["timer_minutes"], 12.5);
}

#[sqlx::test]
async fn saving_replaces_everything(pool: PgPool) {
    let first = json!({ "title": "A", "tags": ["x"], "lines": [{ "name": "a" }, { "name": "b" }],
        "steps": [{ "text": "one" }] });
    let saved = create(&pool, first).await;
    let uri = format!("{URI}/{}", saved["id"]);
    let saved = ok(
        &pool,
        Method::PUT,
        &uri,
        json!({ "lines": [{ "name": "b" }] }),
    )
    .await;
    assert_eq!(saved["title"], Value::Null);
    assert_eq!(saved["tags"], json!([]));
    assert_eq!(saved["lines"].as_array().unwrap().len(), 1);
    assert_eq!(saved["steps"], json!([]));
}

#[sqlx::test]
async fn linking_reuses_ingredients_by_name_or_alias(pool: PgPool) {
    let flour = ingredient(&pool, json!({ "name": "Flour", "aliases": ["AP flour"] })).await;
    let saved = create(
        &pool,
        json!({ "lines": [
            { "name": "flour", "link": true },
            { "name": "ap flour", "link": true },
            { "name": "Yeast", "link": true },
            { "name": "yeast", "link": true },
            { "name": "Salt", "ingredient_id": 999, "link": true },
            { "name": "Flour" },
        ] }),
    )
    .await;
    let id = |i: usize| &saved["lines"][i]["ingredient_id"];
    assert_eq!(id(0), &flour);
    assert_eq!(id(1), &flour);
    assert_eq!(id(2), id(3));
    assert!(id(4).is_number(), "a deleted ingredient is made again");
    assert_eq!(id(5), &Value::Null, "text stays text");
    let all = ok(&pool, Method::GET, "/api/ingredients", Value::Null).await;
    assert_eq!(all.as_array().unwrap().len(), 3);
    assert_eq!(all[0]["used_in"], 1);
}

#[sqlx::test]
async fn costs_convert_units_and_split_by_serving(pool: PgPool) {
    // 120 g in a cup, $1 for a kilogram.
    let flour = ingredient(
        &pool,
        json!({ "name": "Flour", "density_g_per_ml": 0.5, "price": 1, "price_per_unit": "kg" }),
    )
    .await;
    let egg = ingredient(
        &pool,
        json!({ "name": "Egg", "each_weight_g": 50, "price": 2, "price_per_amount": 100,
            "price_per_unit": "g" }),
    )
    .await;
    let saved = create(
        &pool,
        json!({ "servings": 2, "lines": [
            { "ingredient_id": flour, "qty_min": 2, "qty_max": 4, "entered_unit": "cup" },
            { "ingredient_id": egg, "qty_min": 3 },
            { "ingredient_id": egg, "qty_min": 1, "optional": true },
            { "ingredient_id": flour, "qty_mode": "to_taste" },
        ] }),
    )
    .await;
    let cost = &saved["cost"];
    assert_eq!(cost["incomplete"], false, "{cost}");
    close(&cost["total"]["low"], 3.24);
    close(&cost["total"]["high"], 3.48);
    close(&cost["per_serving"]["low"], 1.62);
    close(&cost["optional"]["low"], 1.0);
    assert_eq!(saved["lines"][3]["cost"], Value::Null);
}

#[sqlx::test]
async fn every_problem_is_named(pool: PgPool) {
    let priced = |name: &str| json!({ "name": name, "price": 1, "price_per_unit": "g" });
    let flour = ingredient(&pool, priced("Flour")).await;
    let oil = ingredient(&pool, priced("Oil")).await;
    let butter = ingredient(&pool, json!({ "name": "Butter" })).await;
    let mut gone = priced("Saffron");
    gone["unavailable"] = true.into();
    let gone = ingredient(&pool, gone).await;
    ok(
        &pool,
        Method::POST,
        &format!("/api/ingredients/{oil}/unverify"),
        Value::Null,
    )
    .await;
    let saved = create(
        &pool,
        json!({ "lines": [
            { "ingredient_id": oil, "qty_min": 1, "entered_unit": "g" },
            { "ingredient_id": butter, "qty_min": 1, "entered_unit": "g" },
            { "ingredient_id": flour, "qty_min": 1, "entered_unit": "cup" },
            { "ingredient_id": flour, "qty_min": 1 },
            { "ingredient_id": flour },
            { "ingredient_id": gone, "qty_min": 1, "entered_unit": "g" },
            { "name": "Ice" },
        ] }),
    )
    .await;
    assert_eq!(
        messages(&saved["cost"]),
        [
            "Missing price: Butter",
            "Missing density: Flour",
            "Missing weight of one: Flour",
            "No quantity: Flour",
            "Unavailable at Pasadena: Saffron",
            "Not linked to an ingredient: Ice",
            "Uses unverified data: Oil",
        ]
    );
    assert_eq!(saved["cost"]["incomplete"], true);
    close(&saved["cost"]["total"]["low"], 1.0);
}

#[sqlx::test]
async fn sub_recipes_roll_up(pool: PgPool) {
    let flour = ingredient(
        &pool,
        json!({ "name": "Flour", "price": 1, "price_per_unit": "kg" }),
    )
    .await;
    let dough = create(
        &pool,
        json!({ "title": "Dough", "yield_amount": 1, "yield_unit": "kg", "active_minutes": 20,
            "density_g_per_ml": 0.5,
            "lines": [{ "ingredient_id": flour, "qty_min": 600, "entered_unit": "g" }] }),
    )
    .await;
    let pizza = create(
        &pool,
        json!({ "title": "Pizza", "active_minutes": 5, "lines": [
            { "sub_recipe_id": dough["id"], "qty_min": 500, "entered_unit": "g" },
            { "sub_recipe_id": dough["id"], "qty_min": 1, "entered_unit": "l" },
            { "sub_recipe_id": dough["id"], "qty_min": 2, "entered_unit": "batch" },
        ] }),
    )
    .await;
    close(&pizza["lines"][0]["cost"]["low"], 0.3);
    close(&pizza["lines"][0]["batches"], 0.5);
    close(&pizza["lines"][1]["cost"]["low"], 0.3);
    close(&pizza["lines"][2]["cost"]["low"], 1.2);
    close(&pizza["cost"]["active_minutes"], 65.0);
    assert_eq!(pizza["cost"]["incomplete"], false);
    let used = read(&pool, &dough).await["used_in"].clone();
    assert_eq!(used, json!([{ "id": pizza["id"], "title": "Pizza" }]));

    let all = ok(&pool, Method::GET, URI, Value::Null).await;
    let listed = all
        .as_array()
        .unwrap()
        .iter()
        .find(|r| r["title"] == "Pizza");
    assert_eq!(listed.unwrap()["ingredient_ids"], json!([flour]));
    assert_eq!(listed.unwrap()["line_names"][0], "Dough");
}

#[sqlx::test]
async fn sub_recipe_problems_name_the_sub_recipe(pool: PgPool) {
    let sauce = create(
        &pool,
        json!({ "title": "Sauce", "yield_amount": 1, "yield_unit": "cup",
            "lines": [{ "name": "Basil", "link": true, "qty_min": 1 }] }),
    )
    .await;
    let plain = create(&pool, json!({ "title": "Dough" })).await;
    let line =
        |id: &Value, unit: &str| json!({ "sub_recipe_id": id, "qty_min": 1, "entered_unit": unit });
    let pizza = create(
        &pool,
        json!({ "lines": [
            line(&sauce["id"], "cup"), line(&plain["id"], "g"), line(&sauce["id"], "g"),
            { "sub_recipe_id": sauce["id"] },
        ] }),
    )
    .await;
    assert_eq!(
        messages(&pizza["cost"]),
        [
            "Sauce: Missing price: Basil",
            "No yield: Dough",
            "Missing density: Sauce",
            "No quantity: Sauce",
        ]
    );
}

#[sqlx::test]
async fn cycles_are_refused_and_change_nothing(pool: PgPool) {
    let a = create(&pool, json!({ "title": "A" })).await;
    let b = create(
        &pool,
        json!({ "title": "B", "lines": [{ "sub_recipe_id": a["id"] }] }),
    )
    .await;
    let c = create(
        &pool,
        json!({ "title": "C", "lines": [{ "sub_recipe_id": b["id"] }] }),
    )
    .await;
    let uri = format!("{URI}/{}", a["id"]);
    for (id, title) in [(&c["id"], "C"), (&a["id"], "Changed")] {
        let input = json!({ "title": "Changed", "lines": [{ "sub_recipe_id": id }] });
        let (status, reply) = call(&pool, Method::PUT, &uri, input).await;
        assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
        let message = reply["message"].as_str().unwrap();
        assert!(
            message.starts_with(&format!("{title} already uses")),
            "{message}"
        );
    }
    assert_eq!(read(&pool, &a).await["title"], "A");
}

#[sqlx::test]
async fn deleting_leaves_text_behind(pool: PgPool) {
    let butter = ingredient(&pool, json!({ "name": "Butter" })).await;
    let sauce = create(&pool, json!({ "title": "Sauce" })).await;
    let pizza = create(
        &pool,
        json!({ "lines": [
            { "ingredient_id": butter, "qty_min": 2, "entered_unit": "tbsp" },
            { "sub_recipe_id": sauce["id"] },
        ] }),
    )
    .await;
    ok(
        &pool,
        Method::DELETE,
        &format!("/api/ingredients/{butter}"),
        Value::Null,
    )
    .await;
    ok(
        &pool,
        Method::DELETE,
        &format!("{URI}/{}", sauce["id"]),
        Value::Null,
    )
    .await;
    let lines = read(&pool, &pizza).await["lines"].clone();
    assert_eq!(lines[0]["free_text"], "Butter");
    assert_eq!(lines[0]["qty_min"], 30.0);
    assert_eq!(lines[1]["free_text"], "Sauce");
}

#[sqlx::test]
async fn rating_and_favorite(pool: PgPool) {
    let saved = create(&pool, json!({})).await;
    let rating = format!("{URI}/{}/rating", saved["id"]);
    let favorite = format!("{URI}/{}/favorite", saved["id"]);
    ok(&pool, Method::PUT, &rating, json!({ "rating": 4 })).await;
    ok(
        &pool,
        Method::PUT,
        &favorite,
        json!({ "is_favorite": true }),
    )
    .await;
    let now = read(&pool, &saved).await;
    assert_eq!(
        (&now["rating"], &now["is_favorite"]),
        (&json!(4), &json!(true))
    );
    let (status, _) = call(&pool, Method::PUT, &rating, json!({ "rating": 6 })).await;
    assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);

    // An edit does not touch them.
    let uri = format!("{URI}/{}", saved["id"]);
    let edited = ok(&pool, Method::PUT, &uri, json!({ "title": "New" })).await;
    assert_eq!(edited["rating"], 4);
}

#[sqlx::test]
async fn negative_numbers_are_refused(pool: PgPool) {
    for bad in [
        json!({ "servings": -1 }),
        json!({ "lines": [{ "qty_min": -1 }] }),
        json!({ "steps": [{ "timer_minutes": -1 }] }),
    ] {
        let (status, _) = call(&pool, Method::POST, URI, bad).await;
        assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
    }
    let (status, _) = call(&pool, Method::PUT, "/api/recipes/99", json!({})).await;
    assert_eq!(status, StatusCode::NOT_FOUND);
}

async fn upload(pool: &PgPool, bytes: Vec<u8>) -> (StatusCode, Value) {
    let req = Request::post("/api/images")
        .body(Body::from(bytes))
        .unwrap();
    let res = send(pool, req).await;
    let status = res.status();
    (status, serde_json::from_str(&body(res).await).unwrap())
}

#[sqlx::test]
async fn photos_attach_on_save_and_go_when_removed(pool: PgPool) {
    let mut png = std::io::Cursor::new(Vec::new());
    image::DynamicImage::new_rgb8(2000, 1000)
        .write_to(&mut png, image::ImageFormat::Png)
        .unwrap();
    let (status, photo) = upload(&pool, png.into_inner()).await;
    assert_eq!(status, StatusCode::CREATED);
    let file = format!("/api/images/files/{}", photo["thumb"].as_str().unwrap());

    let input = json!({ "images": [{ "id": photo["id"], "caption": "Done" }] });
    let saved = create(&pool, input).await;
    assert_eq!(saved["images"][0]["caption"], "Done");
    assert_eq!(get(pool.clone(), &file).await.status(), StatusCode::OK);

    let uri = format!("{URI}/{}", saved["id"]);
    let saved = ok(&pool, Method::PUT, &uri, json!({})).await;
    assert_eq!(saved["images"], json!([]));
    assert_eq!(
        get(pool.clone(), &file).await.status(),
        StatusCode::NOT_FOUND
    );

    let (status, _) = upload(&pool, b"not a photo".to_vec()).await;
    assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
}

#[sqlx::test]
async fn imports_never_reach_the_home_network(pool: PgPool) {
    for url in [
        "http://127.0.0.1:5433/",
        "http://192.168.0.1/",
        "http://localhost/",
        "nonsense",
    ] {
        let (status, _) = call(&pool, Method::POST, "/api/import", json!({ "url": url })).await;
        assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY, "{url}");
    }
}
