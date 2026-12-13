use std::path::Path;

use axum::{
    body::Body,
    http::{Request, StatusCode},
    response::Response,
};
use http_body_util::BodyExt;
use serde_json::Value;
use sqlx::PgPool;
use tower::ServiceExt;

async fn get(pool: PgPool, uri: &str) -> Response {
    let app = recipe_manager::app(pool, Path::new("tests/static"));
    let req = Request::get(uri).body(Body::empty()).unwrap();
    app.oneshot(req).await.unwrap()
}

async fn body(res: Response) -> String {
    let bytes = res.into_body().collect().await.unwrap().to_bytes();
    String::from_utf8(bytes.to_vec()).unwrap()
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
