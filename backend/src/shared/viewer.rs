//! Who is asking, and what they may change. Everyone who is logged in may look at everything.
use std::future::ready;

use axum::{extract::FromRequestParts, http::request::Parts};

use super::error::{ApiError, ApiResult};
use crate::db::accounts::Account;

/// Whoever sent the request. Nobody in particular when the app has no accounts, and then they may
/// do everything. Put on every request by the login check.
#[derive(Clone, Debug)]
pub struct Viewer(pub Option<Account>);

impl Viewer {
    pub fn id(&self) -> Option<i32> {
        self.0.as_ref().map(|account| account.id)
    }

    pub fn is_admin(&self) -> bool {
        self.0.as_ref().is_none_or(|account| account.admin)
    }

    pub fn check_admin(&self) -> ApiResult<()> {
        if self.is_admin() {
            return Ok(());
        }
        Err(ApiError::Forbidden("Only an admin can do that"))
    }

    /// For something made by `created_by`.
    pub fn check_edit(&self, created_by: Option<i32>) -> ApiResult<()> {
        if self.is_admin() || (created_by.is_some() && created_by == self.id()) {
            return Ok(());
        }
        Err(ApiError::Forbidden(
            "Only whoever added this, or an admin, can change it",
        ))
    }
}

impl<S: Send + Sync> FromRequestParts<S> for Viewer {
    type Rejection = ApiError;

    fn from_request_parts(parts: &mut Parts, _: &S) -> impl Future<Output = ApiResult<Self>> {
        // Missing only if a route skipped the login check, which must not open it up.
        let viewer = parts.extensions.get::<Self>().cloned();
        ready(viewer.ok_or(ApiError::LoggedOut))
    }
}

/// Asking for this in a handler turns away everyone who is not an admin.
pub struct Admin;

impl<S: Send + Sync> FromRequestParts<S> for Admin {
    type Rejection = ApiError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> ApiResult<Self> {
        let viewer = Viewer::from_request_parts(parts, state).await?;
        viewer.check_admin().map(|()| Self)
    }
}
