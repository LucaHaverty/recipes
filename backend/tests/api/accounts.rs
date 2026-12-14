//! What standard accounts may and may not change.
use axum::{
    body::Body,
    http::{
        Method, Request, StatusCode,
        header::{CONTENT_TYPE, COOKIE, SET_COOKIE},
    },
};
use recipe_manager::{
    db::{accounts, ingredients},
    shared::login::hash_password,
};
use serde_json::{Value, json};
use sqlx::PgPool;

use crate::{body, send};

const PASSWORD: &str = "correct horse";

/// Somebody who is logged in.
struct User {
    pool: PgPool,
    cookie: String,
}

impl User {
    async fn new(pool: &PgPool, name: &str, admin: bool) -> Self {
        let hash = hash_password(PASSWORD).unwrap();
        accounts::save(pool, name, &hash, admin).await.unwrap();
        let request = Request::post("/api/session")
            .header(CONTENT_TYPE, "application/json")
            .body(Body::from(
                json!({ "username": name, "password": PASSWORD }).to_string(),
            ));
        let response = send(pool, request.unwrap()).await;
        let cookie = response.headers()[SET_COOKIE].to_str().unwrap();
        Self {
            pool: pool.clone(),
            cookie: cookie.split(';').next().unwrap().into(),
        }
    }

    async fn call(&self, method: Method, uri: &str, json: Value) -> (StatusCode, Value) {
        let request = Request::builder()
            .method(method)
            .uri(format!("/api{uri}"))
            .header(CONTENT_TYPE, "application/json")
            .header(COOKIE, &self.cookie)
            .body(Body::from(json.to_string()));
        let response = send(&self.pool, request.unwrap()).await;
        let status = response.status();
        let reply = serde_json::from_str(&body(response).await).unwrap_or(Value::Null);
        (status, reply)
    }

    async fn ok(&self, method: Method, uri: &str, json: Value) -> Value {
        let (status, reply) = self.call(method, uri, json).await;
        assert!(status.is_success(), "{uri}: {status} {reply}");
        reply
    }

    async fn get(&self, uri: &str) -> Value {
        self.ok(Method::GET, uri, Value::Null).await
    }

    async fn refused(&self, method: Method, uri: &str, json: Value) {
        let (status, _) = self.call(method.clone(), uri, json).await;
        assert_eq!(status, StatusCode::FORBIDDEN, "{method} {uri}");
    }
}

fn find<'a>(list: &'a Value, name: &str) -> &'a Value {
    let mut all = list.as_array().unwrap().iter();
    all.find(|i| i["name"] == name).unwrap()
}

#[sqlx::test]
async fn what_affects_everyone_is_for_admins(pool: PgPool) {
    let admin = User::new(&pool, "boss", true).await;
    let guest = User::new(&pool, "guest", false).await;
    ingredients::seed(&pool, &ingredients::starter_seeds())
        .await
        .unwrap();
    let ingredient = &guest.get("/ingredients").await[0]["id"];
    let recipe = json!({ "title": "Soup", "tags": ["dinner"] });
    admin.ok(Method::POST, "/recipes", recipe).await;
    let tag = &guest.get("/tags").await[0]["id"];
    let store = &guest.get("/stores").await[0]["id"];

    for (method, uri, body) in [
        (
            Method::PATCH,
            "/settings".into(),
            json!({ "store_id": store }),
        ),
        (
            Method::PATCH,
            "/settings".into(),
            json!({ "theme": "light" }),
        ),
        (Method::POST, "/stores".into(), json!({ "name": "Mine" })),
        (
            Method::PUT,
            format!("/stores/{store}"),
            json!({ "name": "Mine" }),
        ),
        (Method::DELETE, format!("/stores/{store}"), Value::Null),
        (
            Method::PUT,
            format!("/tags/{tag}"),
            json!({ "name": "mine" }),
        ),
        (Method::DELETE, format!("/tags/{tag}"), Value::Null),
        (Method::GET, "/backups".into(), Value::Null),
        (Method::GET, "/backups/download".into(), Value::Null),
        (Method::PUT, format!("/ingredients/{ingredient}"), json!({})),
        (
            Method::PUT,
            format!("/ingredients/{ingredient}?verify=true"),
            json!({}),
        ),
        (
            Method::PUT,
            format!("/ingredients/{ingredient}/price"),
            json!({ "price": 1 }),
        ),
        (
            Method::POST,
            format!("/ingredients/{ingredient}/verify"),
            Value::Null,
        ),
        (
            Method::POST,
            format!("/ingredients/{ingredient}/unverify"),
            Value::Null,
        ),
        (
            Method::POST,
            format!("/ingredients/{ingredient}/merge/2"),
            Value::Null,
        ),
        (
            Method::DELETE,
            format!("/ingredients/{ingredient}"),
            Value::Null,
        ),
    ] {
        guest.refused(method, &uri, body).await;
    }
    admin
        .ok(Method::PATCH, "/settings", json!({ "theme": "light" }))
        .await;
    let uri = format!("/ingredients/{ingredient}/verify");
    admin.ok(Method::POST, &uri, Value::Null).await;
}

#[sqlx::test]
async fn a_recipe_is_changed_by_its_author_or_an_admin(pool: PgPool) {
    // Saved before there were accounts.
    let old = crate::ok(
        &pool,
        Method::POST,
        "/api/recipes",
        json!({ "title": "Old" }),
    )
    .await;
    let admin = User::new(&pool, "boss", true).await;
    let author = User::new(&pool, "author", false).await;
    let other = User::new(&pool, "other", false).await;
    let recipe = author
        .ok(Method::POST, "/recipes", json!({ "title": "Pie" }))
        .await;
    assert_eq!(recipe["author"], "author");
    let uri = format!("/recipes/{}", recipe["id"]);

    assert_eq!(other.get(&uri).await["title"], "Pie");
    assert_eq!(other.get("/recipes").await.as_array().unwrap().len(), 2);
    let old_uri = format!("/recipes/{}", old["id"]);
    for (who, uri) in [(&other, &uri), (&author, &old_uri)] {
        let (rating, favorite) = (format!("{uri}/rating"), format!("{uri}/favorite"));
        who.refused(Method::PUT, uri, json!({ "title": "Mine" }))
            .await;
        who.refused(Method::DELETE, uri, Value::Null).await;
        who.refused(Method::PUT, &rating, json!({ "rating": 1 }))
            .await;
        who.refused(Method::PUT, &favorite, json!({ "is_favorite": true }))
            .await;
    }

    author
        .ok(Method::PUT, &uri, json!({ "title": "Apple pie" }))
        .await;
    author
        .ok(
            Method::PUT,
            &format!("{uri}/rating"),
            json!({ "rating": 5 }),
        )
        .await;
    let edited = admin
        .ok(Method::PUT, &uri, json!({ "title": "Best pie" }))
        .await;
    assert_eq!(
        edited["author"], "author",
        "an admin's edit does not take it over"
    );
    author.ok(Method::DELETE, &uri, Value::Null).await;
    admin.ok(Method::DELETE, &old_uri, Value::Null).await;
}

#[sqlx::test]
async fn only_admins_make_verified_ingredients(pool: PgPool) {
    let admin = User::new(&pool, "boss", true).await;
    let cook = User::new(&pool, "cook", false).await;
    let other = User::new(&pool, "other", false).await;
    let typed = json!({ "name": "Sumac" });
    let sumac = cook.ok(Method::POST, "/ingredients", typed).await;
    assert_eq!(sumac["verified"], false);
    let recipe = json!({ "lines": [{ "name": "Za'atar", "link": true }] });
    cook.ok(Method::POST, "/recipes", recipe).await;
    assert_eq!(
        find(&cook.get("/ingredients").await, "Za'atar")["verified"],
        false
    );
    let kale = admin
        .ok(Method::POST, "/ingredients", json!({ "name": "Kale" }))
        .await;
    assert_eq!(kale["verified"], true);

    // Its author can still correct it, but then it needs another look.
    let uri = format!("/ingredients/{}", sumac["id"]);
    let price = format!("{uri}/price");
    let verify = format!("{uri}/verify");
    for (change, body) in [
        (&uri, json!({ "name": "Sumac", "category": "Spices" })),
        (&price, json!({ "price": 3, "price_per_unit": "oz" })),
    ] {
        admin.ok(Method::POST, &verify, Value::Null).await;
        other.refused(Method::PUT, change, body.clone()).await;
        assert_eq!(
            find(&cook.get("/ingredients").await, "Sumac")["verified"],
            true
        );
        let changed = cook.ok(Method::PUT, change, body).await;
        assert_eq!(changed["verified"], false, "{change}");
    }
    let name = json!({ "name": "Sumac" });
    cook.refused(Method::PUT, &format!("{uri}?verify=true"), name.clone())
        .await;
    let saved = admin
        .ok(Method::PUT, &format!("{uri}?verify=true"), name)
        .await;
    assert_eq!(saved["verified"], true);
}

#[sqlx::test]
async fn everyone_has_their_own_shopping_list(pool: PgPool) {
    crate::ok(
        &pool,
        Method::POST,
        "/api/shopping",
        json!({ "name": "Milk" }),
    )
    .await;
    let guest = User::new(&pool, "guest", false).await;
    let admin = User::new(&pool, "boss", true).await;
    assert_eq!(guest.get("/shopping").await, json!([]));
    let list = admin.get("/shopping").await;
    assert_eq!(list[0]["name"], "Milk", "the list from before accounts");

    guest
        .ok(Method::POST, "/shopping", json!({ "name": "Tea" }))
        .await;
    let ids = &list[0]["ids"];
    let checked = json!({ "ids": ids, "checked": true });
    guest.ok(Method::PUT, "/shopping/checked", checked).await;
    guest
        .ok(Method::POST, "/shopping/remove", json!({ "ids": ids }))
        .await;
    assert_eq!(admin.get("/shopping").await, list);
    let recipe = json!({ "lines": [{ "name": "Rice" }] });
    let recipe = guest.ok(Method::POST, "/recipes", recipe).await;
    let uri = format!("/shopping/recipes/{}", recipe["id"]);
    guest.ok(Method::POST, &uri, json!({ "scale": 1 })).await;
    assert_eq!(guest.get("/shopping").await.as_array().unwrap().len(), 2);
    assert_eq!(admin.get("/shopping").await, list);
}

#[sqlx::test]
async fn removing_an_account_logs_it_out_and_keeps_its_recipes(pool: PgPool) {
    let admin = User::new(&pool, "boss", true).await;
    let guest = User::new(&pool, "guest", false).await;
    let recipe = guest
        .ok(Method::POST, "/recipes", json!({ "title": "Pie" }))
        .await;
    assert!(accounts::remove(&pool, "GUEST").await.unwrap());
    assert!(!accounts::remove(&pool, "guest").await.unwrap());
    let (status, _) = guest.call(Method::GET, "/recipes", Value::Null).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    let uri = format!("/recipes/{}", recipe["id"]);
    assert_eq!(admin.get(&uri).await["author"], Value::Null);
}
