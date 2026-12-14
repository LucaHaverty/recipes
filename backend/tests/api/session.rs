use std::path::Path;

use axum::{
    Router,
    body::Body,
    http::{
        Method, Request, StatusCode,
        header::{CONTENT_TYPE, COOKIE, SET_COOKIE},
    },
    response::Response,
};
use recipe_manager::shared::login::{Login, hash_password};
use serde_json::{Value, json};
use sqlx::PgPool;
use tower::ServiceExt;

const PASSWORD: &str = "correct horse";

fn app(pool: &PgPool, password: &str) -> Router {
    let mut state = super::state(pool);
    state.login = Login::new(Some(hash_password(password).unwrap())).unwrap();
    recipe_manager::app(state, Path::new("tests/static"))
}

async fn send(app: &Router, method: Method, uri: &str, cookie: &str, json: Value) -> Response {
    let request = Request::builder()
        .method(method)
        .uri(uri)
        .header(CONTENT_TYPE, "application/json")
        .header(COOKIE, format!("other=1; {cookie}"))
        .header("x-forwarded-proto", "https")
        .body(Body::from(json.to_string()))
        .unwrap();
    app.clone().oneshot(request).await.unwrap()
}

async fn log_in(app: &Router, password: &str) -> Response {
    let body = json!({ "password": password });
    send(app, Method::POST, "/api/session", "", body).await
}

async fn can_read(app: &Router, cookie: &str) -> bool {
    let response = send(app, Method::GET, "/api/recipes", cookie, Value::Null).await;
    response.status() == StatusCode::OK
}

#[sqlx::test]
async fn nothing_is_open_without_logging_in(pool: PgPool) {
    let app = app(&pool, PASSWORD);
    for (method, uri) in [
        (Method::GET, "/api/recipes"),
        (Method::GET, "/api/ingredients"),
        (Method::GET, "/api/settings"),
        (Method::GET, "/api/shopping"),
        (Method::GET, "/api/stores"),
        (Method::GET, "/api/tags"),
        (Method::GET, "/api/backups"),
        (Method::GET, "/api/backups/download"),
        (Method::GET, "/api/images/files/1.jpg"),
        (Method::GET, "/api/nope"),
        (Method::POST, "/api/images"),
        (Method::POST, "/api/import"),
        (Method::DELETE, "/api/recipes/1"),
    ] {
        for cookie in ["", "session=", "session=guess"] {
            let response = send(&app, method.clone(), uri, cookie, Value::Null).await;
            assert_eq!(
                response.status(),
                StatusCode::UNAUTHORIZED,
                "{method} {uri}"
            );
        }
    }
    // The page itself has to load to ask for the password.
    let response = send(&app, Method::GET, "/", "", Value::Null).await;
    assert_eq!(response.status(), StatusCode::OK);
}

#[sqlx::test]
async fn logging_in_and_out(pool: PgPool) {
    let site = app(&pool, PASSWORD);
    let wrong = log_in(&site, "correct horses").await;
    assert_eq!(wrong.status(), StatusCode::UNPROCESSABLE_ENTITY);
    assert!(wrong.headers().get(SET_COOKIE).is_none());

    let right = log_in(&site, PASSWORD).await;
    assert_eq!(right.status(), StatusCode::NO_CONTENT);
    let set = right.headers()[SET_COOKIE].to_str().unwrap();
    for flag in ["HttpOnly", "SameSite=Lax", "Secure"] {
        assert!(set.contains(flag), "{set}");
    }
    let cookie = set.split(';').next().unwrap();
    assert!(can_read(&site, cookie).await);

    // A restart keeps it, a new password does not.
    assert!(!can_read(&app(&pool, "another password"), cookie).await);
    send(&site, Method::DELETE, "/api/session", cookie, Value::Null).await;
    assert!(!can_read(&site, cookie).await);
}

#[sqlx::test]
async fn guessing_is_cut_off(pool: PgPool) {
    let app = app(&pool, PASSWORD);
    for _ in 0..10 {
        log_in(&app, "guess").await;
    }
    let right = log_in(&app, PASSWORD).await;
    assert_eq!(right.status(), StatusCode::UNPROCESSABLE_ENTITY);
    assert!(super::body(right).await.contains("Too many"));
}
