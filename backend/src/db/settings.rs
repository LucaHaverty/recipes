use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use sqlx::{PgPool, types::Json};
use ts_rs::TS;

use crate::domain::units::UnitSystem;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "lowercase")]
#[ts(export)]
pub enum Theme {
    Dark,
    Light,
    System,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(rename_all = "lowercase")]
#[ts(export)]
pub enum RangeCost {
    Range,
    Midpoint,
}

/// App-wide choices. Stored one row per key, so anything never set uses the default here.
#[derive(Serialize, Deserialize, TS)]
#[serde(default)]
#[ts(export)]
pub struct Settings {
    /// The store whose prices are used everywhere.
    pub store_id: Option<i32>,
    pub unit_system: UnitSystem,
    pub currency: String,
    pub theme: Theme,
    pub range_cost: RangeCost,
    /// How far, relative to the amount, a fraction may be from the exact value.
    pub rounding_tolerance: f64,
    /// Tablespoons at which volumes switch to cups.
    pub cups_from_tbsp: f64,
    pub exact_digits: i32,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            store_id: None,
            unit_system: UnitSystem::Imperial,
            currency: "USD".into(),
            theme: Theme::Dark,
            range_cost: RangeCost::Range,
            rounding_tolerance: 0.05,
            cups_from_tbsp: 4.0,
            exact_digits: 5,
        }
    }
}

pub async fn get(pool: &PgPool) -> anyhow::Result<Settings> {
    let rows: Option<Json<Value>> =
        sqlx::query_scalar("SELECT jsonb_object_agg(key, value) FROM settings")
            .fetch_one(pool)
            .await?;
    Ok(rows.map_or_else(
        || Ok(Settings::default()),
        |Json(v)| serde_json::from_value(v),
    )?)
}

/// Changes only the keys given. The caller has checked that they are valid.
pub async fn set(pool: &PgPool, changes: &Map<String, Value>) -> sqlx::Result<()> {
    sqlx::query(
        "INSERT INTO settings (key, value) SELECT key, value FROM jsonb_each($1)
         ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = now()",
    )
    .bind(Json(changes))
    .execute(pool)
    .await?;
    Ok(())
}
