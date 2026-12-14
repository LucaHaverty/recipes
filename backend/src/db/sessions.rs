use sqlx::PgPool;

const DAYS: i32 = 180;
/// How long a browser should keep its cookie, in seconds.
pub const SECONDS: i32 = DAYS * 24 * 60 * 60;

pub async fn create(pool: &PgPool, token_hash: &str) -> sqlx::Result<()> {
    sqlx::query("DELETE FROM sessions WHERE expires_at < now()")
        .execute(pool)
        .await?;
    sqlx::query("INSERT INTO sessions VALUES ($1, now() + make_interval(days => $2))")
        .bind(token_hash)
        .bind(DAYS)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn is_valid(pool: &PgPool, token_hash: &str) -> sqlx::Result<bool> {
    sqlx::query_scalar(
        "SELECT EXISTS (SELECT FROM sessions WHERE token_hash = $1 AND expires_at > now())",
    )
    .bind(token_hash)
    .fetch_one(pool)
    .await
}

pub async fn delete(pool: &PgPool, token_hash: &str) -> sqlx::Result<()> {
    sqlx::query("DELETE FROM sessions WHERE token_hash = $1")
        .bind(token_hash)
        .execute(pool)
        .await?;
    Ok(())
}
