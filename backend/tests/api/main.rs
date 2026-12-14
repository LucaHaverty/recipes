mod accounts;
mod ingredients;
mod recipes;
mod session;
mod shopping;
mod stores;
mod tags;

use std::path::Path;

use recipe_manager::shared::{backups::Backups, login::Login, photos::Photos, state::AppState};

use axum::{
    body::Body,
    http::{Method, Request, StatusCode, header::CONTENT_TYPE},
    response::Response,
};
use http_body_util::BodyExt;
use serde_json::Value;
use sqlx::PgPool;
use tower::ServiceExt;

fn state(pool: &PgPool) -> AppState {
    AppState {
        pool: pool.clone(),
        photos: Photos(std::env::temp_dir()),
        backups: Backups::default(),
        login: Login::default(),
    }
}

async fn send(pool: &PgPool, req: Request<Body>) -> Response {
    let app = recipe_manager::app(state(pool), Path::new("tests/static"));
    app.oneshot(req).await.unwrap()
}

async fn get(pool: PgPool, uri: &str) -> Response {
    send(&pool, Request::get(uri).body(Body::empty()).unwrap()).await
}

async fn body(res: Response) -> String {
    let bytes = res.into_body().collect().await.unwrap().to_bytes();
    String::from_utf8(bytes.to_vec()).unwrap()
}

/// Sends JSON and returns the status with the parsed reply (`Null` when there is no body).
async fn call(pool: &PgPool, method: Method, uri: &str, json: Value) -> (StatusCode, Value) {
    let req = Request::builder()
        .method(method)
        .uri(uri)
        .header(CONTENT_TYPE, "application/json")
        .body(Body::from(json.to_string()))
        .unwrap();
    let res = send(pool, req).await;
    let status = res.status();
    (
        status,
        serde_json::from_str(&body(res).await).unwrap_or(Value::Null),
    )
}

/// `call` for requests that must succeed.
async fn ok(pool: &PgPool, method: Method, uri: &str, json: Value) -> Value {
    let (status, reply) = call(pool, method, uri, json).await;
    assert!(status.is_success(), "{uri}: {status} {reply}");
    reply
}

#[sqlx::test]
async fn health_reports_the_database(pool: PgPool) {
    let res = get(pool, "/api/health").await;
    assert_eq!(res.status(), StatusCode::OK);
    let json: Value = serde_json::from_str(&body(res).await).unwrap();
    assert_ne!(json["postgres"].as_str().unwrap(), "");
}

#[sqlx::test]
async fn unknown_api_paths_are_json_404s(pool: PgPool) {
    let res = get(pool, "/api/nope").await;
    assert_eq!(res.status(), StatusCode::NOT_FOUND);
    assert_eq!(body(res).await, r#"{"message":"Not found"}"#);
}

#[sqlx::test]
async fn client_routes_serve_the_frontend(pool: PgPool) {
    let res = get(pool, "/recipes/12").await;
    assert_eq!(res.status(), StatusCode::OK);
    assert!(body(res).await.contains("test shell"));
}

#[sqlx::test]
async fn backups_are_off_unless_set_up(pool: PgPool) {
    let status = ok(&pool, Method::GET, "/api/backups", Value::Null).await;
    assert_eq!(status["enabled"], false);
    let res = get(pool, "/api/backups/download").await;
    assert_eq!(res.status(), StatusCode::NOT_FOUND);
}
