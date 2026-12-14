use recipe_manager::{
    app, db,
    shared::{backups::Backups, config::Config, photos::Photos, state::AppState},
};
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
            },
            &config.static_dir,
        ),
    )
    .with_graceful_shutdown(shutdown())
    .await?;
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
