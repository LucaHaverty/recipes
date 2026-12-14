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
    db::{
        accounts::{self, Account},
        sessions as db,
    },
    shared::{
        error::{ApiError, ApiResult},
        login::{Login, new_token, token_hash},
        state::AppState,
        viewer::Viewer,
    },
};

const NAME: &str = "session";
/// How long a browser that asked to be remembered stays logged in.
const REMEMBERED_DAYS: i32 = 180;
/// Others forget when they are closed, but not all of them do.
const OTHERWISE_DAYS: i32 = 1;

pub fn router() -> Router<AppState> {
    Router::new().route("/", get(status).post(log_in).delete(log_out))
}

#[derive(Serialize, TS)]
#[ts(export)]
pub struct Session {
    /// Whether this app has accounts.
    pub password_needed: bool,
    pub logged_in: bool,
    /// Who is logged in.
    pub account: Option<Account>,
}

#[derive(Deserialize)]
struct Credentials {
    username: String,
    password: String,
    #[serde(default)]
    remember: bool,
}

async fn status(State(pool): State<PgPool>, headers: HeaderMap) -> ApiResult<Json<Session>> {
    let viewer = viewer(&pool, &headers).await?;
    Ok(Json(Session {
        password_needed: accounts::any(&pool).await?,
        logged_in: viewer.is_some(),
        account: viewer.and_then(|viewer| viewer.0),
    }))
}

async fn log_in(
    State(pool): State<PgPool>,
    State(login): State<Login>,
    headers: HeaderMap,
    Json(sent): Json<Credentials>,
) -> ApiResult<Response> {
    let account = login.check(&pool, &sent.username, sent.password).await?;
    let token = new_token()?;
    let days = if sent.remember {
        REMEMBERED_DAYS
    } else {
        OTHERWISE_DAYS
    };
    db::create(&pool, &token_hash(&token), account.id, days).await?;
    let seconds = sent.remember.then_some(days * 24 * 60 * 60);
    Ok(with_cookie(&headers, &token, seconds))
}

async fn log_out(State(pool): State<PgPool>, headers: HeaderMap) -> ApiResult<Response> {
    if let Some(token) = token(&headers) {
        db::delete(&pool, &token_hash(token)).await?;
    }
    Ok(with_cookie(&headers, "", Some(0)))
}

/// Without `seconds` the browser keeps it until it is closed.
fn with_cookie(headers: &HeaderMap, token: &str, seconds: Option<i32>) -> Response {
    // Set by the proxy that adds HTTPS.
    let https = headers
        .get("x-forwarded-proto")
        .is_some_and(|proto| proto == "https");
    let secure = if https { "; Secure" } else { "" };
    let age = seconds.map_or(String::new(), |seconds| format!("; Max-Age={seconds}"));
    let cookie = format!("{NAME}={token}; Path=/; HttpOnly; SameSite=Lax{age}{secure}");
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

/// Who is asking, or nothing when they still have to log in.
async fn viewer(pool: &PgPool, headers: &HeaderMap) -> ApiResult<Option<Viewer>> {
    if let Some(token) = token(headers)
        && let Some(account) = db::account(pool, &token_hash(token)).await?
    {
        return Ok(Some(Viewer(Some(account))));
    }
    Ok((!accounts::any(pool).await?).then_some(Viewer(None)))
}

/// Turns away everyone who still has to log in, and tells the rest of the app who is asking.
pub async fn guard(
    State(pool): State<PgPool>,
    mut request: Request,
    next: Next,
) -> ApiResult<Response> {
    let viewer = viewer(&pool, request.headers()).await?;
    let viewer = viewer.ok_or(ApiError::LoggedOut)?;
    request.extensions_mut().insert(viewer);
    Ok(next.run(request).await)
}
