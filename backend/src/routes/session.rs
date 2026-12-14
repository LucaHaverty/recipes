use axum::{
    Json, Router,
    extract::{Request, State},
    http::{
        HeaderMap, StatusCode,
        header::{COOKIE, SET_COOKIE},
    },
    middleware::Next,
    response::{IntoResponse, Response},
    routing::get,
};
use serde::{Deserialize, Serialize};
use sqlx::PgPool;
use ts_rs::TS;

use crate::{
    db::sessions as db,
    shared::{
        error::{ApiError, ApiResult},
        login::Login,
        state::AppState,
    },
};

const NAME: &str = "session";

pub fn router() -> Router<AppState> {
    Router::new().route("/", get(status).post(log_in).delete(log_out))
}

#[derive(Serialize, TS)]
#[ts(export)]
pub struct Session {
    /// Whether this app has a password.
    pub password_needed: bool,
    pub logged_in: bool,
}

#[derive(Deserialize)]
struct Password {
    password: String,
}

async fn status(
    State(pool): State<PgPool>,
    State(login): State<Login>,
    headers: HeaderMap,
) -> ApiResult<Json<Session>> {
    Ok(Json(Session {
        password_needed: login.is_needed(),
        logged_in: is_logged_in(&pool, &login, &headers).await?,
    }))
}

async fn log_in(
    State(pool): State<PgPool>,
    State(login): State<Login>,
    headers: HeaderMap,
    Json(Password { password }): Json<Password>,
) -> ApiResult<Response> {
    let token = login.log_in(password).await?;
    db::create(&pool, &login.token_hash(&token)).await?;
    Ok(with_cookie(&headers, &token, db::SECONDS))
}

async fn log_out(
    State(pool): State<PgPool>,
    State(login): State<Login>,
    headers: HeaderMap,
) -> ApiResult<Response> {
    if let Some(token) = token(&headers) {
        db::delete(&pool, &login.token_hash(token)).await?;
    }
    Ok(with_cookie(&headers, "", 0))
}

fn with_cookie(headers: &HeaderMap, token: &str, seconds: i32) -> Response {
    // Set by the proxy that adds HTTPS.
    let https = headers
        .get("x-forwarded-proto")
        .is_some_and(|proto| proto == "https");
    let secure = if https { "; Secure" } else { "" };
    let cookie =
        format!("{NAME}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={seconds}{secure}");
    (StatusCode::NO_CONTENT, [(SET_COOKIE, cookie)]).into_response()
}

fn token(headers: &HeaderMap) -> Option<&str> {
    headers
        .get_all(COOKIE)
        .iter()
        .filter_map(|value| value.to_str().ok())
        .flat_map(|cookies| cookies.split(';'))
        .find_map(|cookie| cookie.trim().strip_prefix(NAME)?.strip_prefix('='))
}

async fn is_logged_in(pool: &PgPool, login: &Login, headers: &HeaderMap) -> ApiResult<bool> {
    if !login.is_needed() {
        return Ok(true);
    }
    let Some(token) = token(headers) else {
        return Ok(false);
    };
    Ok(db::is_valid(pool, &login.token_hash(token)).await?)
}

/// Turns away everyone who still has to log in.
pub async fn guard(
    State(pool): State<PgPool>,
    State(login): State<Login>,
    request: Request,
    next: Next,
) -> ApiResult<Response> {
    if !is_logged_in(&pool, &login, request.headers()).await? {
        return Err(ApiError::LoggedOut);
    }
    Ok(next.run(request).await)
}
