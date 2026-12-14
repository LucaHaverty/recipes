use serde::Serialize;
use sqlx::{FromRow, PgPool};
use ts_rs::TS;

/// Somebody who can log in.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, FromRow, TS)]
#[ts(export)]
pub struct Account {
    pub id: i32,
    pub username: String,
    /// May change everything. Others only change what they added.
    pub admin: bool,
}

pub async fn any(pool: &PgPool) -> sqlx::Result<bool> {
    sqlx::query_scalar("SELECT EXISTS (SELECT FROM accounts)")
        .fetch_one(pool)
        .await
}

pub async fn list(pool: &PgPool) -> sqlx::Result<Vec<Account>> {
    sqlx::query_as("SELECT id, username, admin FROM accounts ORDER BY lower(username)")
        .fetch_all(pool)
        .await
}

/// The account with this name, in any case, and its password's hash.
pub async fn find(pool: &PgPool, username: &str) -> sqlx::Result<Option<(Account, String)>> {
    let found: Option<(i32, String, bool, String)> = sqlx::query_as(
        "SELECT id, username, admin, password_hash FROM accounts
         WHERE lower(username) = lower($1)",
    )
    .bind(username)
    .fetch_optional(pool)
    .await?;
    Ok(found.map(|(id, username, admin, hash)| {
        let account = Account {
            id,
            username,
            admin,
        };
        (account, hash)
    }))
}

/// Adds an account, or gives an existing one a new password and role and logs it out everywhere.
/// An admin takes over the shopping list from before there were accounts.
pub async fn save(
    pool: &PgPool,
    username: &str,
    password_hash: &str,
    admin: bool,
) -> sqlx::Result<i32> {
    let mut tx = pool.begin().await?;
    let id: i32 = sqlx::query_scalar(
        "INSERT INTO accounts (username, password_hash, admin) VALUES ($1, $2, $3)
         ON CONFLICT (lower(username)) DO UPDATE SET
             username = excluded.username, password_hash = excluded.password_hash,
             admin = excluded.admin
         RETURNING id",
    )
    .bind(username)
    .bind(password_hash)
    .bind(admin)
    .fetch_one(&mut *tx)
    .await?;
    sqlx::query("DELETE FROM sessions WHERE account_id = $1")
        .bind(id)
        .execute(&mut *tx)
        .await?;
    if admin {
        sqlx::query("UPDATE shopping_items SET account_id = $1 WHERE account_id IS NULL")
            .bind(id)
            .execute(&mut *tx)
            .await?;
    }
    tx.commit().await?;
    Ok(id)
}

/// Its recipes and ingredients stay, for admins to change. An admin's shopping list waits for the
/// next admin. Returns false when there is no such account.
pub async fn remove(pool: &PgPool, username: &str) -> sqlx::Result<bool> {
    let mut tx = pool.begin().await?;
    sqlx::query(
        "UPDATE shopping_items SET account_id = NULL FROM accounts a
         WHERE a.id = account_id AND a.admin AND lower(a.username) = lower($1)",
    )
    .bind(username)
    .execute(&mut *tx)
    .await?;
    let done = sqlx::query("DELETE FROM accounts WHERE lower(username) = lower($1)")
        .bind(username)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(done.rows_affected() > 0)
}
