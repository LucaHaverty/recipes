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

/// What an amount measures. Canonical amounts are in g, ml or items.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, TS, sqlx::Type)]
#[serde(rename_all = "lowercase")]
#[sqlx(type_name = "text", rename_all = "lowercase")]
#[ts(export)]
pub enum Kind {
    Weight,
    Volume,
    Count,
}

/// The kind and size of a unit by name. Anything that is not a known unit, such as "clove" or
/// "can", is something you count.
pub fn unit_info(name: Option<&str>) -> (Kind, f64) {
    let unit = name
        .and_then(|n| serde_json::from_value::<Unit>(n.into()).ok())
        .unwrap_or(Unit::Each);
    (unit.kind(), unit.to_base())
}

/// Multiplier that turns an amount of one kind into another. `Err` names the missing fact.
pub fn convert(
    from: Kind,
    to: Kind,
    density: Option<f64>,
    each_weight: Option<f64>,
) -> Result<f64, MissingFact> {
    if from == to {
        return Ok(1.0);
    }
    let grams = |kind| match kind {
        Kind::Weight => Ok(1.0),
        Kind::Volume => density.filter(|d| *d > 0.0).ok_or(MissingFact::Density),
        Kind::Count => each_weight
            .filter(|w| *w > 0.0)
            .ok_or(MissingFact::EachWeight),
    };
    Ok(grams(from)? / grams(to)?)
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum MissingFact {
    Density,
    EachWeight,
}

impl Unit {
    pub const fn kind(self) -> Kind {
        match self {
            Self::G | Self::Kg | Self::Oz | Self::Lb => Kind::Weight,
            Self::Ml | Self::L | Self::Tsp | Self::Tbsp | Self::Cup => Kind::Volume,
            Self::Each => Kind::Count,
        }
    }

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
        kind: Kind,
        base: f64,
    }

    #[test]
    fn factors_match_the_shared_fixture() {
        let fixture: HashMap<String, Expected> =
            serde_json::from_str(include_str!("../../../fixtures/units.json")).unwrap();
        assert_eq!(fixture.len(), 10);
        for (name, expected) in fixture {
            let unit: Unit = serde_json::from_value(name.clone().into()).unwrap();
            assert_eq!(unit.kind(), expected.kind, "{name}");
            assert!((unit.to_base() - expected.base).abs() < 1e-9, "{name}");
        }
    }

    #[test]
    fn kinds_convert_through_weight() {
        use Kind::{Count, Volume, Weight};
        let density = Some(0.5);
        let each = Some(50.0);
        assert_eq!(convert(Volume, Weight, density, None), Ok(0.5));
        assert_eq!(convert(Weight, Volume, density, None), Ok(2.0));
        assert_eq!(convert(Count, Volume, density, each), Ok(100.0));
        assert_eq!(convert(Volume, Volume, None, None), Ok(1.0));
        assert_eq!(
            convert(Volume, Weight, None, each),
            Err(MissingFact::Density)
        );
        assert_eq!(
            convert(Weight, Count, Some(0.5), None),
            Err(MissingFact::EachWeight)
        );
        assert_eq!(
            convert(Volume, Weight, Some(0.0), None),
            Err(MissingFact::Density)
        );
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
