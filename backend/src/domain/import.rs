//! Reading the recipe that most recipe sites describe in their page as schema.org JSON-LD.
use serde::Serialize;
use serde_json::Value;
use ts_rs::TS;

use crate::db::images::Image;

/// What was found, as text for the editor to parse. Nothing is saved until the user has seen it.
#[derive(Debug, Default, Serialize, TS)]
#[ts(export)]
pub struct ImportedRecipe {
    pub title: Option<String>,
    pub description: Option<String>,
    pub servings: Option<f64>,
    pub servings_unit: Option<String>,
    pub active_minutes: Option<f64>,
    pub passive_minutes: Option<f64>,
    pub tags: Vec<String>,
    pub lines: Vec<String>,
    pub steps: Vec<String>,
    pub image: Option<Image>,
}

const MAX_TAGS: usize = 6;

/// The recipe in a page and the address of its photo, or nothing if it does not describe one.
pub fn read_page(html: &str) -> Option<(ImportedRecipe, Option<String>)> {
    let recipe = scripts(html).find_map(|json| {
        let json: Value = serde_json::from_str(json.trim()).ok()?;
        find_recipe(&json).cloned()
    })?;
    let minutes = |key: &str| recipe[key].as_str().and_then(duration);
    let active = minutes("prepTime");
    let total = minutes("totalTime");
    let passive = match (total, active) {
        (Some(total), Some(active)) if total > active => Some(total - active),
        (Some(total), None) => Some(total),
        _ => minutes("cookTime"),
    };
    let (servings, servings_unit) = servings(&recipe["recipeYield"]);
    let mut steps = Vec::new();
    read_steps(&recipe["recipeInstructions"], &mut steps);
    let mut tags = Vec::new();
    for key in ["recipeCategory", "recipeCuisine"] {
        for tag in texts(&recipe[key]).iter().flat_map(|t| t.split(',')) {
            let tag = tag.trim().to_lowercase();
            if !tag.is_empty() && !tags.contains(&tag) {
                tags.push(tag);
            }
        }
    }
    tags.truncate(MAX_TAGS);
    let imported = ImportedRecipe {
        title: texts(&recipe["name"]).into_iter().next(),
        description: texts(&recipe["description"]).into_iter().next(),
        servings,
        servings_unit,
        active_minutes: active,
        passive_minutes: passive,
        tags,
        lines: texts(&recipe["recipeIngredient"]),
        steps,
        image: None,
    };
    Some((imported, image_address(&recipe["image"])))
}

/// The contents of every JSON-LD script in the page.
fn scripts(html: &str) -> impl Iterator<Item = &str> {
    html.split("<script").skip(1).filter_map(|rest| {
        let (attributes, rest) = rest.split_once('>')?;
        let body = rest.split("</script").next()?;
        attributes.contains("application/ld+json").then_some(body)
    })
}

/// Looks through lists and `@graph` for something whose `@type` is, or includes, `Recipe`.
fn find_recipe(json: &Value) -> Option<&Value> {
    match json {
        Value::Array(items) => items.iter().find_map(find_recipe),
        Value::Object(fields) => {
            let is_recipe = match fields.get("@type") {
                Some(Value::String(kind)) => kind == "Recipe",
                Some(Value::Array(kinds)) => kinds.iter().any(|kind| kind == "Recipe"),
                _ => false,
            };
            if is_recipe {
                return Some(json);
            }
            ["@graph", "mainEntity"]
                .iter()
                .find_map(|key| find_recipe(fields.get(*key)?))
        }
        _ => None,
    }
}

/// A field that may be one text or a list of them.
fn texts(json: &Value) -> Vec<String> {
    let found = match json {
        Value::String(text) => vec![clean(text)],
        Value::Array(items) => items.iter().flat_map(texts).collect(),
        _ => vec![],
    };
    found.into_iter().filter(|text| !text.is_empty()).collect()
}

/// Plain text on one line: no HTML, `&amp;` or doubled spaces.
fn clean(text: &str) -> String {
    // Some sites escape twice.
    let decoded = html_escape::decode_html_entities(text).into_owned();
    let decoded = html_escape::decode_html_entities(&decoded);
    let mut plain = String::with_capacity(decoded.len());
    let mut rest = decoded.as_ref();
    while let Some(start) = rest.find('<') {
        let tag = &rest[start..];
        let is_tag =
            tag[1..].starts_with(|c: char| c.is_ascii_alphabetic() || c == '/' || c == '!');
        // Others, such as line breaks, stand between words.
        let name = tag[1..].trim_start_matches('/');
        let inline = ["a ", "a>", "b>", "i>", "em>", "strong", "span"]
            .iter()
            .any(|inline| name.starts_with(inline));
        let end = tag.find('>').filter(|_| is_tag);
        plain.push_str(&rest[..start]);
        if let Some(end) = end {
            if !inline {
                plain.push(' ');
            }
            rest = &tag[end + 1..];
        } else {
            plain.push('<');
            rest = &tag[1..];
        }
    }
    plain.push_str(rest);
    plain.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn read_steps(json: &Value, steps: &mut Vec<String>) {
    match json {
        Value::String(text) => {
            let breaks = text
                .replace("</p>", "\n")
                .replace("</li>", "\n")
                .replace("<br", "\n<br");
            steps.extend(breaks.lines().map(clean).filter(|step| !step.is_empty()));
        }
        Value::Array(items) => items.iter().for_each(|item| read_steps(item, steps)),
        Value::Object(fields) => {
            if let Some(items) = fields.get("itemListElement") {
                // A section such as "For the sauce" introduces its first step.
                let first = steps.len();
                read_steps(items, steps);
                if let (Some(name), Some(step)) = (
                    fields.get("name").and_then(Value::as_str),
                    steps.get_mut(first),
                ) {
                    *step = format!("{}: {step}", clean(name).trim_end_matches(':'));
                }
            } else {
                let text = fields.get("text").or_else(|| fields.get("name"));
                read_steps(text.unwrap_or(&Value::Null), steps);
            }
        }
        _ => {}
    }
}

/// "Makes 24 cookies" is 24 and "cookies". Of several, the first with a number in it.
fn servings(json: &Value) -> (Option<f64>, Option<String>) {
    if let Some(number) = json.as_f64() {
        return (Some(number), None);
    }
    if let Value::Array(items) = json {
        let mut found = items.iter().map(servings).filter(|(n, _)| n.is_some());
        let first = found.next().unwrap_or_default();
        // Sites often list "24" and then "24 cookies".
        return match found.find(|(n, unit)| *n == first.0 && unit.is_some()) {
            Some(better) if first.1.is_none() => better,
            _ => first,
        };
    }
    let text = json.as_str().map_or_default(clean);
    let Some(start) = text.find(|c: char| c.is_ascii_digit()) else {
        return (None, None);
    };
    let rest = &text[start..];
    let end = rest
        .find(|c: char| !c.is_ascii_digit() && c != '.')
        .unwrap_or(rest.len());
    let unit = rest[end..].trim().to_lowercase();
    // Not "to 6 servings", "servings" or other things that are not a kind of food.
    let is_name = unit.chars().all(|c| c.is_alphabetic() || c == ' ')
        && !["serving", "people", "person", "portion"]
            .iter()
            .any(|word| unit.contains(word));
    (
        rest[..end].trim_end_matches('.').parse().ok(),
        (is_name && !unit.is_empty()).then_some(unit),
    )
}

/// Minutes in an ISO 8601 duration such as `PT1H30M`. Zero means the site left it out.
fn duration(text: &str) -> Option<f64> {
    let mut minutes = 0.0;
    let mut number = String::new();
    let mut in_time = false;
    for c in text.trim().strip_prefix('P')?.chars() {
        match c {
            'T' => in_time = true,
            '0'..='9' | '.' => number.push(c),
            _ => {
                let amount: f64 = std::mem::take(&mut number).parse().ok()?;
                minutes += amount
                    * match (c, in_time) {
                        ('D', false) => 1440.0,
                        ('H', true) => 60.0,
                        ('M', true) => 1.0,
                        ('S', true) => 1.0 / 60.0,
                        _ => return None,
                    };
            }
        }
    }
    (minutes > 0.0).then(|| minutes.round())
}

fn image_address(json: &Value) -> Option<String> {
    match json {
        Value::String(address) => Some(address.clone()),
        Value::Array(items) => items.iter().find_map(image_address),
        Value::Object(fields) => ["url", "contentUrl"]
            .iter()
            .find_map(|key| image_address(fields.get(*key)?)),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    fn page(json: &Value) -> String {
        format!(
            "<html><script>var a = 1 < 2;</script>
             <script type='application/ld+json'>not json</script>
             <script class=\"x\" type=\"application/ld+json\">{json}</script></html>"
        )
    }

    #[test]
    fn a_typical_page() {
        let html = page(&json!({ "@graph": [
            { "@type": "WebPage" },
            { "@type": ["Recipe", "NewsArticle"],
              "name": "Mac &amp;amp; cheese",
              "description": "<p>Rich &amp; creamy.</p>",
              "recipeYield": ["24", "24 cookies"],
              "prepTime": "PT20M", "cookTime": "PT1H", "totalTime": "P0DT1H30M",
              "recipeCategory": "Dinner, Side", "recipeCuisine": ["American"],
              "recipeIngredient": ["2 cups  flour", "", "1&#189; cups milk"],
              "image": [{ "@type": "ImageObject", "url": "https://example.com/a.jpg" }],
              "recipeInstructions": [
                { "@type": "HowToSection", "name": "Sauce:", "itemListElement": [
                    { "@type": "HowToStep", "text": "Melt <b>butter</b>." },
                    { "@type": "HowToStep", "text": "Whisk." } ] },
                { "@type": "HowToStep", "name": "Bake." } ] },
        ] }));
        let (recipe, image) = read_page(&html).unwrap();
        assert_eq!(recipe.title.unwrap(), "Mac & cheese");
        assert_eq!(recipe.description.unwrap(), "Rich & creamy.");
        assert_eq!(
            (recipe.servings, recipe.servings_unit.as_deref()),
            (Some(24.0), Some("cookies"))
        );
        assert_eq!(
            (recipe.active_minutes, recipe.passive_minutes),
            (Some(20.0), Some(70.0))
        );
        assert_eq!(recipe.tags, ["dinner", "side", "american"]);
        assert_eq!(recipe.lines, ["2 cups flour", "1½ cups milk"]);
        assert_eq!(recipe.steps, ["Sauce: Melt butter.", "Whisk.", "Bake."]);
        assert_eq!(image.unwrap(), "https://example.com/a.jpg");
    }

    #[test]
    fn steps_in_one_text_are_split() {
        let html = page(&json!([{ "@type": "Recipe",
            "recipeInstructions": "<ol><li>Mix</li><li>Bake at < 200 degrees</li></ol>" }]));
        let (recipe, image) = read_page(&html).unwrap();
        assert_eq!(recipe.steps, ["Mix", "Bake at < 200 degrees"]);
        assert_eq!(image, None);
    }

    #[test]
    fn pages_without_a_recipe() {
        assert!(read_page("<html></html>").is_none());
        assert!(read_page("<script type=application/ld+json").is_none());
        assert!(read_page(&page(&json!({ "@type": "Article" }))).is_none());
    }

    #[test]
    fn servings_and_durations() {
        assert_eq!(servings(&json!(4)), (Some(4.0), None));
        assert_eq!(servings(&json!("4 to 6 servings")), (Some(4.0), None));
        assert_eq!(
            servings(&json!("Makes 1 loaf")),
            (Some(1.0), Some("loaf".into()))
        );
        assert_eq!(servings(&json!("A crowd")), (None, None));
        assert_eq!(duration("PT90M"), Some(90.0));
        assert_eq!(duration("P1DT2H"), Some(1560.0));
        assert_eq!(duration("PT0M"), None);
        assert_eq!(duration("soon"), None);
    }
}
