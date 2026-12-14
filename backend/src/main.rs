use anyhow::{bail, ensure};
use recipe_manager::{
    app,
    db::{self, accounts},
    shared::{
        backups::Backups,
        config::Config,
        login::{Login, hash_password},
        photos::Photos,
        state::AppState,
    },
};
use sqlx::PgPool;
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")),
        )
        .init();

    let config = Config::from_env()?;
    let pool = db::connect(&config.database_url).await?;

    let words: Vec<String> = std::env::args().skip(1).collect();
    if !words.is_empty() {
        return account(&pool, &words).await;
    }

    db::ingredients::seed(&pool, &db::ingredients::starter_seeds()).await?;

    std::fs::create_dir_all(&config.images_dir)?;
    let backups = Backups::new(
        config.backup_dir,
        config.images_dir.clone(),
        config.database_url,
    );
    let photos = Photos(config.images_dir);
    photos
        .delete(&db::images::delete_abandoned(&pool).await?)
        .await;

    tokio::spawn(backups.clone().keep_daily());

    let listener = tokio::net::TcpListener::bind(&config.listen_addr).await?;
    tracing::info!("listening on {}", config.listen_addr);
    axum::serve(
        listener,
        app(
            AppState {
                pool,
                photos,
                backups,
                login: Login::default(),
            },
            &config.static_dir,
        ),
    )
    .with_graceful_shutdown(shutdown())
    .await?;
    Ok(())
}

/// `account add NAME [--admin]`, `account remove NAME` and `account list`. Accounts are only made
/// here, by whoever runs the server.
async fn account(pool: &PgPool, words: &[String]) -> anyhow::Result<()> {
    let words: Vec<&str> = words.iter().map(String::as_str).collect();
    let (name, admin) = match words[..] {
        ["account", "list"] => {
            for account in accounts::list(pool).await? {
                let role = if account.admin { "admin" } else { "standard" };
                println!("{} ({role})", account.username);
            }
            return Ok(());
        }
        ["account", "remove", name] => {
            ensure!(
                accounts::remove(pool, name).await?,
                "There is no account called {name}"
            );
            println!("Removed {name}");
            if !accounts::any(pool).await? {
                println!("No accounts are left, so everyone who can reach the app can use it");
            }
            return Ok(());
        }
        ["account", "add", name] => (name, false),
        ["account", "add", name, "--admin"] => (name, true),
        _ => bail!("Use: account add NAME [--admin], account remove NAME, or account list"),
    };
    ensure!(
        !name.is_empty() && !name.starts_with('-') && !name.contains(char::is_whitespace),
        "A username cannot have spaces or start with a dash"
    );
    // Not an argument, as those are visible to everyone on the computer.
    let mut password = String::new();
    std::io::stdin().read_line(&mut password)?;
    let hash = hash_password(password.trim_end_matches(['\r', '\n']))?;
    accounts::save(pool, name, &hash, admin).await?;
    println!("{name} can log in");
    Ok(())
}

/// Resolves on Ctrl+C or, in a container, SIGTERM.
async fn shutdown() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };
    #[cfg(unix)]
    let term = async {
        use tokio::signal::unix::{SignalKind, signal};
        match signal(SignalKind::terminate()) {
            Ok(mut s) => {
                s.recv().await;
            }
            Err(_) => std::future::pending().await,
        }
    };
    #[cfg(not(unix))]
    let term = std::future::pending::<()>();
    tokio::select! { () = ctrl_c => {}, () = term => {} }
}
