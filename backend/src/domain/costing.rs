//! What a recipe costs at the selected store, and everything that stops it being exact.
use std::{collections::HashMap, rc::Rc};

use serde::Serialize;
use ts_rs::TS;

use super::units::{Kind, MissingFact, Unit, convert, unit_info};
use crate::db::{
    ingredients::Ingredient,
    recipes::{Line, QtyMode, Recipe},
};

/// Sub-recipes nested deeper than this are not followed.
pub const MAX_DEPTH: usize = 12;

/// Low and high ends. They differ only when a line has a range.
#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, TS)]
#[ts(export)]
pub struct CostRange {
    pub low: f64,
    pub high: f64,
}

impl CostRange {
    fn add(&mut self, other: Self) {
        self.low += other.low;
        self.high += other.high;
    }
}

/// `Missing` makes a cost a lower bound (red). `Unverified` only warns (amber).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "lowercase")]
#[ts(export)]
pub enum Tone {
    Missing,
    Unverified,
}

/// Something to fix, and where to fix it.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, TS)]
#[ts(export)]
pub struct Issue {
    pub tone: Tone,
    pub message: String,
    pub ingredient_id: Option<i32>,
    pub recipe_id: Option<i32>,
}

#[derive(Clone, Debug, Default, Serialize, TS)]
#[ts(export)]
pub struct LineCost {
    /// Missing when the line cannot be priced at all.
    pub cost: Option<CostRange>,
    pub issues: Vec<Issue>,
    /// For a sub-recipe: how many batches this line uses, at the low end.
    pub batches: Option<f64>,
}

#[derive(Clone, Debug, Default, Serialize, TS)]
#[ts(export)]
pub struct RecipeCost {
    /// A lower bound when `incomplete`.
    pub total: CostRange,
    pub per_serving: Option<CostRange>,
    /// Optional lines, which `total` leaves out.
    pub optional: Option<CostRange>,
    pub incomplete: bool,
    pub issues: Vec<Issue>,
    /// This recipe's times plus those of its sub-recipes, scaled.
    pub active_minutes: f64,
    pub passive_minutes: f64,
    #[serde(skip)]
    pub lines: Vec<LineCost>,
}

/// Everything needed to cost any recipe.
pub struct Book {
    pub recipes: HashMap<i32, Recipe>,
    /// In order, by recipe.
    pub lines: HashMap<i32, Vec<Line>>,
    pub ingredients: HashMap<i32, Ingredient>,
    pub store: String,
}

/// Costs recipes, remembering each one so shared sub-recipes are worked out once.
pub struct Coster<'a> {
    book: &'a Book,
    done: HashMap<i32, Rc<RecipeCost>>,
}

impl<'a> Coster<'a> {
    pub fn new(book: &'a Book) -> Self {
        Self {
            book,
            done: HashMap::new(),
        }
    }

    pub fn recipe(&mut self, id: i32) -> Rc<RecipeCost> {
        self.at_depth(id, 0)
    }

    fn at_depth(&mut self, id: i32, depth: usize) -> Rc<RecipeCost> {
        if let Some(done) = self.done.get(&id) {
            return Rc::clone(done);
        }
        let mut sum = RecipeCost::default();
        let book = self.book;
        if let Some(recipe) = book.recipes.get(&id) {
            sum.active_minutes = f64::from(recipe.active_minutes.unwrap_or(0));
            sum.passive_minutes = f64::from(recipe.passive_minutes.unwrap_or(0));
        }
        for line in book.lines.get(&id).into_iter().flatten() {
            let priced = self.line(line, depth, &mut sum);
            if line.optional == Some(true) {
                if let Some(cost) = priced.cost {
                    sum.optional.get_or_insert_default().add(cost);
                }
            } else {
                if let Some(cost) = priced.cost {
                    sum.total.add(cost);
                }
                for issue in &priced.issues {
                    sum.incomplete |= issue.tone == Tone::Missing;
                    if !sum.issues.contains(issue) {
                        sum.issues.push(issue.clone());
                    }
                }
            }
            sum.lines.push(priced);
        }
        // Red before amber.
        sum.issues.sort_by_key(|i| i.tone == Tone::Unverified);
        let servings = book.recipes.get(&id).and_then(|r| r.servings);
        sum.per_serving = servings.filter(|s| *s > 0.0).map(|servings| CostRange {
            low: sum.total.low / servings,
            high: sum.total.high / servings,
        });
        let sum = Rc::new(sum);
        self.done.insert(id, Rc::clone(&sum));
        sum
    }

    fn line(&mut self, line: &Line, depth: usize, sum: &mut RecipeCost) -> LineCost {
        if matches!(line.qty_mode, Some(QtyMode::ToTaste | QtyMode::Pinch)) {
            return LineCost::default();
        }
        if let Some(id) = line.sub_recipe_id {
            return self.sub_recipe(line, id, depth, sum);
        }
        if let Some(ingredient) = line
            .ingredient_id
            .and_then(|id| self.book.ingredients.get(&id))
        {
            return self.ingredient(line, ingredient);
        }
        match &line.free_text {
            Some(text) => missing(format!("Not linked to an ingredient: {text}"), None, None),
            None => LineCost::default(),
        }
    }

    fn ingredient(&self, line: &Line, i: &Ingredient) -> LineCost {
        let name = i.name.as_deref().unwrap_or("Unnamed ingredient");
        let problem = |what: &str| missing(format!("{what}: {name}"), Some(i.id), None);

        let Some((low, high)) = ends(line) else {
            let mut cost = problem("No quantity");
            cost.issues[0].recipe_id = line.recipe_id;
            cost.issues[0].ingredient_id = None;
            return cost;
        };
        if i.unavailable == Some(true) {
            return problem(&format!("Unavailable at {}", self.book.store));
        }
        let (Some(price), Some(unit)) = (i.price_per_base, i.price_per_unit) else {
            return problem("Missing price");
        };
        let (from, _) = unit_info(line.entered_unit.as_deref());
        match convert(from, Unit::kind(unit), i.density_g_per_ml, i.each_weight_g) {
            Ok(factor) => LineCost {
                cost: Some(CostRange {
                    low: low * factor * price,
                    high: high * factor * price,
                }),
                issues: if i.verified == Some(true) {
                    vec![]
                } else {
                    vec![Issue {
                        tone: Tone::Unverified,
                        message: format!("Uses unverified data: {name}"),
                        ingredient_id: Some(i.id),
                        recipe_id: None,
                    }]
                },
                batches: None,
            },
            Err(MissingFact::Density) => problem("Missing density"),
            Err(MissingFact::EachWeight) => problem("Missing weight of one"),
        }
    }

    fn sub_recipe(&mut self, line: &Line, id: i32, depth: usize, sum: &mut RecipeCost) -> LineCost {
        let Some(sub) = self.book.recipes.get(&id) else {
            return LineCost::default();
        };
        let title = sub.title.as_deref().unwrap_or("Untitled recipe");
        if depth >= MAX_DEPTH {
            return missing(format!("Nested too deeply: {title}"), None, Some(id));
        }
        let (low, high) = match batches(line, sub) {
            Ok(batches) => batches,
            Err(what) => {
                // A missing quantity is fixed here, anything else on the sub-recipe.
                let fix = if what == "No quantity" {
                    line.recipe_id
                } else {
                    Some(id)
                };
                return missing(format!("{what}: {title}"), None, fix);
            }
        };
        let batch = self.at_depth(id, depth + 1);
        sum.active_minutes += batch.active_minutes * low;
        sum.passive_minutes += batch.passive_minutes * low;
        let issues = batch.issues.iter().map(|issue| Issue {
            message: match issue.tone {
                Tone::Missing => format!("{title}: {}", issue.message),
                Tone::Unverified => issue.message.clone(),
            },
            ..issue.clone()
        });
        LineCost {
            cost: Some(CostRange {
                low: batch.total.low * low,
                high: batch.total.high * high,
            }),
            issues: issues.collect(),
            batches: Some(low),
        }
    }
}

/// How many batches of `sub` a line uses, or what is missing to know that.
pub fn batches(line: &Line, sub: &Recipe) -> Result<(f64, f64), &'static str> {
    let (low, high) = ends(line).ok_or("No quantity")?;
    if line.entered_unit.as_deref() == Some("batch") {
        return Ok((low, high));
    }
    let (Some(yields), Some(kind)) = (sub.yield_qty.filter(|y| *y > 0.0), sub.yield_kind) else {
        return Err("No yield");
    };
    let (used, _) = unit_info(line.entered_unit.as_deref());
    let factor = convert(used, kind, sub.density_g_per_ml, None).map_err(|fact| match fact {
        MissingFact::Density => "Missing density",
        MissingFact::EachWeight if kind == Kind::Count => {
            "Yield is a count, not a weight or volume"
        }
        MissingFact::EachWeight => "Yield is not a count",
    })?;
    Ok((low * factor / yields, high * factor / yields))
}

/// Low and high canonical amounts.
pub fn ends(line: &Line) -> Option<(f64, f64)> {
    let low = line.qty_min.or(line.qty_max)?;
    let high = line.qty_max.unwrap_or(low);
    Some((low.min(high), low.max(high)))
}

fn missing(message: String, ingredient_id: Option<i32>, recipe_id: Option<i32>) -> LineCost {
    LineCost {
        cost: None,
        issues: vec![Issue {
            tone: Tone::Missing,
            message,
            ingredient_id,
            recipe_id,
        }],
        batches: None,
    }
}
