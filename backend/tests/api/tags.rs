use axum::http::{Method, StatusCode};
use serde_json::{Value, json};
use sqlx::PgPool;

use crate::{call, ok};

#[sqlx::test]
async fn tags_rename_merge_and_delete(pool: PgPool) {
    for tags in [json!(["soup", "dinner"]), json!(["soups"])] {
        ok(&pool, Method::POST, "/api/recipes", json!({ "tags": tags })).await;
    }
    let list = || async { ok(&pool, Method::GET, "/api/tags", Value::Null).await };
    let before = list().await;
    let id = |name: &str| {
        let all = before.as_array().unwrap().iter();
        let tag = all.into_iter().find(|t| t["name"] == name).unwrap();
        format!("/api/tags/{}", tag["id"])
    };
    ok(
        &pool,
        Method::PUT,
        &id("soups"),
        json!({ "name": " Soup " }),
    )
    .await;
    ok(&pool, Method::PUT, &id("dinner"), json!({ "name": "Main" })).await;
    let after = list().await;
    let names: Vec<_> = after
        .as_array()
        .unwrap()
        .iter()
        .map(|t| &t["name"])
        .collect();
    assert_eq!(names, ["main", "soup"]);
    assert_eq!(after[1]["used_in"], 2);

    ok(&pool, Method::DELETE, &id("dinner"), Value::Null).await;
    assert_eq!(list().await.as_array().unwrap().len(), 1);
    let (status, _) = call(&pool, Method::PUT, &id("soup"), json!({ "name": " " })).await;
    assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
}
