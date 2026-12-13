//! Cleaning shared by every route that saves something.
use super::error::{ApiError, ApiResult};

/// Blank text becomes missing.
pub fn text(value: &mut Option<String>) {
    *value = value.as_deref().and_then(non_blank);
}

pub fn non_blank(text: &str) -> Option<String> {
    let trimmed = text.trim();
    (!trimmed.is_empty()).then(|| trimmed.to_owned())
}

/// Numbers may be missing but not negative.
pub fn not_negative(fields: &[(&str, Option<f64>)]) -> ApiResult<()> {
    for (label, value) in fields {
        if value.is_some_and(|v| v < 0.0) {
            return Err(ApiError::Invalid(format!("{label} cannot be negative")));
        }
    }
    Ok(())
}

/// Explains a clash with a unique name. Any other error passes through.
pub fn name_taken(
    error: sqlx::Error,
    constraint: &str,
    what: &str,
    name: Option<&str>,
) -> ApiError {
    let clashed = error.as_database_error().and_then(|e| e.constraint()) == Some(constraint);
    match name {
        Some(name) if clashed => {
            ApiError::Conflict(format!("You already have {what} called {name}"))
        }
        _ => error.into(),
    }
}
