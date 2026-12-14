use sqlx::PgPool;

use super::accounts::Account;

pub async fn create(
    pool: &PgPool,
    token_hash: &str,
    account_id: i32,
    days: i32,
) -> sqlx::Result<()> {
    sqlx::query("DELETE FROM sessions WHERE expires_at < now()")
        .execute(pool)
        .await?;
    sqlx::query(
        "INSERT INTO sessions (token_hash, account_id, expires_at)
         VALUES ($1, $2, now() + make_interval(days => $3))",
    )
    .bind(token_hash)
    .bind(account_id)
    .bind(days)
    .execute(pool)
    .await?;
    Ok(())
}

/// Who a browser is logged in as.
pub async fn account(pool: &PgPool, token_hash: &str) -> sqlx::Result<Option<Account>> {
    sqlx::query_as(
        "SELECT a.id, a.username, a.admin FROM sessions s JOIN accounts a ON a.id = s.account_id
         WHERE s.token_hash = $1 AND s.expires_at > now()",
    )
    .bind(token_hash)
    .fetch_optional(pool)
    .await
}

pub async fn delete(pool: &PgPool, token_hash: &str) -> sqlx::Result<()> {
    sqlx::query("DELETE FROM sessions WHERE token_hash = $1")
        .bind(token_hash)
        .execute(pool)
        .await?;
    Ok(())
}
