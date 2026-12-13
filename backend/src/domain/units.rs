use serde::{Deserialize, Serialize};
use ts_rs::TS;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, TS, sqlx::Type)]
#[serde(rename_all = "lowercase")]
#[sqlx(type_name = "text", rename_all = "lowercase")]
#[ts(export)]
pub enum Unit {
    G,
    Kg,
    Oz,
    Lb,
    Ml,
    L,
    Tsp,
    Tbsp,
    Cup,
    Each,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, TS, sqlx::Type)]
#[serde(rename_all = "lowercase")]
#[sqlx(type_name = "text", rename_all = "lowercase")]
#[ts(export)]
pub enum UnitSystem {
    Metric,
    Imperial,
    Auto,
}

impl Unit {
    /// How many g, ml or items one of this unit is. Mirrored in `frontend/src/lib/units`,
    /// and both are tested against `fixtures/units.json`.
    pub const fn to_base(self) -> f64 {
        match self {
            Self::G | Self::Ml | Self::Each => 1.0,
            Self::Kg | Self::L => 1000.0,
            Self::Oz => 28.349_523_125,
            Self::Lb => 453.592_37,
            Self::Tsp => 5.0,
            Self::Tbsp => 15.0,
            Self::Cup => 240.0,
        }
    }
}

/// Price per g, ml or item. A missing amount means 1. `None` when it cannot be known.
pub fn price_per_base(price: Option<f64>, amount: Option<f64>, unit: Option<Unit>) -> Option<f64> {
    let base = amount.unwrap_or(1.0) * unit?.to_base();
    (base > 0.0).then_some(price? / base)
}

#[cfg(test)]
mod tests {
    use std::collections::HashMap;

    use super::*;

    #[derive(Deserialize)]
    struct Expected {
        base: f64,
    }

    #[test]
    fn factors_match_the_shared_fixture() {
        let fixture: HashMap<String, Expected> =
            serde_json::from_str(include_str!("../../../fixtures/units.json")).unwrap();
        assert_eq!(fixture.len(), 10);
        for (name, expected) in fixture {
            let unit: Unit = serde_json::from_value(name.clone().into()).unwrap();
            assert!((unit.to_base() - expected.base).abs() < 1e-9, "{name}");
        }
    }

    #[test]
    fn prices_are_normalized() {
        let cases = [
            (Some(4.0), Some(2.0), Some(Unit::Kg), Some(0.002)),
            (Some(4.0), None, Some(Unit::Each), Some(4.0)),
            (Some(0.0), Some(1.0), Some(Unit::G), Some(0.0)),
            (Some(4.0), Some(0.0), Some(Unit::Kg), None),
            (Some(4.0), Some(1.0), None, None),
            (None, Some(1.0), Some(Unit::G), None),
        ];
        for (price, amount, unit, expected) in cases {
            assert_eq!(price_per_base(price, amount, unit), expected);
        }
    }
}
