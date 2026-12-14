//! Turning recipes into things to buy, and the same things into one line.
use serde::{Deserialize, Serialize};
use ts_rs::TS;

use super::{
    costing::{Book, MAX_DEPTH, batches, ends},
    units::{Kind, Unit, UnitSystem, convert, unit_info},
};
use crate::db::{ingredients::Ingredient, shopping::Row};

#[derive(Clone, Debug, PartialEq, Serialize, TS)]
#[ts(export)]
pub struct ShoppingAmount {
    pub kind: Kind,
    pub min: f64,
    pub max: f64,
    pub entered_unit: Option<String>,
}

/// One line of the list: everything needed of one ingredient.
#[derive(Clone, Debug, Serialize, TS)]
#[ts(export)]
pub struct ShoppingItem {
    /// The rows it stands for.
    pub ids: Vec<i32>,
    pub ingredient_id: Option<i32>,
    pub name: Option<String>,
    pub category: Option<String>,
    /// More than one only when they cannot be added up, such as "2" and "100 g".
    pub amounts: Vec<ShoppingAmount>,
    pub recipes: Vec<String>,
    pub checked: bool,
    /// Not sold at the selected store.
    pub unavailable: bool,
    pub density_g_per_ml: Option<f64>,
    pub each_weight_g: Option<f64>,
    pub is_liquid: Option<bool>,
    pub default_unit: Option<Unit>,
    pub default_unit_system: Option<UnitSystem>,
}

/// One thing a recipe needs, to pick from before it goes on the list.
#[derive(Clone, Debug, Serialize, TS)]
#[ts(export)]
pub struct ShoppingChoice {
    #[serde(flatten)]
    #[ts(flatten)]
    pub item: ShoppingItem,
    pub optional: bool,
    /// Probably at home already.
    pub staple: bool,
}

/// A `ShoppingChoice` that was not picked.
#[derive(Deserialize, TS)]
#[ts(export)]
pub struct LeftOut {
    pub ingredient_id: Option<i32>,
    pub name: Option<String>,
    pub optional: bool,
}

impl LeftOut {
    pub fn covers(&self, row: &Row) -> bool {
        self.optional == row.optional
            && self.ingredient_id == row.ingredient_id
            && (row.ingredient_id.is_some() || same_name(self.name.as_ref(), row.name.as_ref()))
    }
}

/// What `flatten` found, each thing once. Something both needed and optional is there as both.
pub fn choices(book: &Book, rows: &[Row]) -> Vec<ShoppingChoice> {
    [false, true]
        .into_iter()
        .flat_map(|optional| {
            let rows: Vec<Row> = rows
                .iter()
                .filter(|row| row.optional == optional)
                .cloned()
                .collect();
            combine(book, &rows).into_iter().map(move |item| {
                let ingredient = item.ingredient_id.and_then(|id| book.ingredients.get(&id));
                ShoppingChoice {
                    staple: ingredient.is_some_and(|i| i.staple == Some(true)),
                    optional,
                    item,
                }
            })
        })
        .collect()
}

fn same_name(a: Option<&String>, b: Option<&String>) -> bool {
    a.map(|name| name.to_lowercase()) == b.map(|name| name.to_lowercase())
}

/// Everything to buy for `scale` batches of a recipe, with sub-recipes broken down.
pub fn flatten(book: &Book, recipe_id: i32, scale: f64) -> Vec<Row> {
    let mut rows = Vec::new();
    let title = book.recipes.get(&recipe_id).and_then(|r| r.title.clone());
    collect(book, recipe_id, (scale, scale), false, 0, &mut rows);
    for row in &mut rows {
        row.recipe_title.clone_from(&title);
    }
    rows
}

fn collect(
    book: &Book,
    id: i32,
    scale: (f64, f64),
    optional: bool,
    depth: usize,
    rows: &mut Vec<Row>,
) {
    for line in book.lines.get(&id).into_iter().flatten() {
        // Everything in an optional sub-recipe is optional.
        let optional = optional || line.optional == Some(true);
        if let Some(sub) = line.sub_recipe_id.and_then(|id| book.recipes.get(&id))
            && depth < MAX_DEPTH
            && let Ok((low, high)) = batches(line, sub)
        {
            let inner = (scale.0 * low, scale.1 * high);
            collect(book, sub.id, inner, optional, depth + 1, rows);
            continue;
        }
        // A sub-recipe whose amount is unknown stays on the list under its own name.
        let name = match line.ingredient_id {
            Some(_) => None,
            None => line.name.clone().or_else(|| line.free_text.clone()),
        };
        if line.ingredient_id.is_none() && name.is_none() {
            continue;
        }
        let amount = ends(line);
        rows.push(Row {
            ingredient_id: line.ingredient_id,
            name,
            qty_min: amount.map(|(low, _)| low * scale.0),
            qty_max: amount.map(|(_, high)| high * scale.1),
            entered_unit: line.entered_unit.clone(),
            optional,
            ..Row::default()
        });
    }
}

/// One item per ingredient or name. What is already checked off stays apart, so adding more of it
/// later shows only what is still needed.
pub fn combine(book: &Book, rows: &[Row]) -> Vec<ShoppingItem> {
    let mut items: Vec<ShoppingItem> = Vec::new();
    for row in rows {
        let ingredient = row.ingredient_id.and_then(|id| book.ingredients.get(&id));
        let name = ingredient.map_or_else(|| row.name.clone(), |i| i.name.clone());
        let checked = row.checked == Some(true);
        let same = |item: &&mut ShoppingItem| {
            item.checked == checked
                && item.ingredient_id == row.ingredient_id
                && (ingredient.is_some() || same_name(item.name.as_ref(), name.as_ref()))
        };
        let item = if let Some(found) = items.iter_mut().find(same) {
            found
        } else {
            items.push(new_item(row.ingredient_id, ingredient, name, checked));
            items.last_mut().expect("just added")
        };
        item.ids.push(row.id);
        if let Some(title) = &row.recipe_title
            && !item.recipes.contains(title)
        {
            item.recipes.push(title.clone());
        }
        add_amount(item, row);
    }
    items
}

fn new_item(
    ingredient_id: Option<i32>,
    i: Option<&Ingredient>,
    name: Option<String>,
    checked: bool,
) -> ShoppingItem {
    ShoppingItem {
        ids: vec![],
        ingredient_id,
        name,
        category: i.and_then(|i| i.category.clone()),
        amounts: vec![],
        recipes: vec![],
        checked,
        unavailable: i.is_some_and(|i| i.unavailable == Some(true)),
        density_g_per_ml: i.and_then(|i| i.density_g_per_ml),
        each_weight_g: i.and_then(|i| i.each_weight_g),
        is_liquid: i.and_then(|i| i.is_liquid),
        default_unit: i.and_then(|i| i.default_unit),
        default_unit_system: i.and_then(|i| i.default_unit_system),
    }
}

fn add_amount(item: &mut ShoppingItem, row: &Row) {
    let Some(min) = row.qty_min else { return };
    let max = row.qty_max.unwrap_or(min);
    let (kind, _) = unit_info(row.entered_unit.as_deref());
    for amount in &mut item.amounts {
        // Cloves and whole heads are both counts, but they do not add up.
        if kind == Kind::Count && amount.kind == kind && amount.entered_unit != row.entered_unit {
            continue;
        }
        if let Ok(by) = convert(kind, amount.kind, item.density_g_per_ml, item.each_weight_g) {
            amount.min += min * by;
            amount.max += max * by;
            return;
        }
    }
    item.amounts.push(ShoppingAmount {
        kind,
        min,
        max,
        entered_unit: row.entered_unit.clone(),
    });
}
