# Product spec

A personal recipe manager: a growing ingredient database, tags, sub-recipes, unit conversion, cost tracking and visual search. Used mostly on a phone in the kitchen.

## Principles
- **Everything is optional.** Saving never fails for missing data; flag it instead. All columns except ids and timestamps are nullable (`Option<T>` in Rust). Fallbacks: "Untitled recipe", "Unnamed ingredient".
- **Flags:** red = missing data makes a result incomplete; amber = uses unverified data; none = fine. Always icon + text, never color alone. Flag only what affects a visible result.
- **Rounded for reading, exact on demand.**
- Tags only, no folders.

Non-goals: sign-up pages, separate libraries per person, public pages, native apps, scale beyond a few thousand recipes, nutrition (for now).

## Data model
Postgres. Quantities and prices are `double precision`. All tables have ids; main records have `created_at`/`updated_at`.

**ingredients**
- `name` (unique when set), `aliases` (jsonb; used in search and autocomplete), `category` (grocery section), `notes`
- `density_g_per_ml`, `each_weight_g`
- `default_unit_system` (`metric`|`imperial`|`auto` = global setting), `default_unit` (hard override)
- `is_liquid`: metric shows ml instead of g
- `staple`: usually at home already, so left off the shopping list unless picked
- `verified`, `verified_at`, `source` (`seed`|`user`), `seed_key`

**stores:** `name`. One is selected app-wide (`store_id` setting). The first is Pasadena.
**ingredient_prices** (one per ingredient and store): `price`, `price_per_amount`, `price_per_unit` (any unit: g, kg, oz, lb, ml, l, tsp, tbsp, cup, each), `price_per_base` (derived and stored: per g, ml or each), `unavailable`
- Every price, cost and availability flag uses the selected store. Switching it switches them all.
- No price at the selected store, or marked unavailable there, is a red flag on any recipe using it.

**recipes**
- `title`, `description`, `notes` (markdown), `source` (URL or book), `rating`, `is_favorite`
- `servings`, `servings_unit` ("cookies", "loaf")
- `yield_qty` (canonical), `yield_kind` (`weight`|`volume`|`count`): used when another recipe includes this one
- `density_g_per_ml`: lets a parent use this recipe by weight or volume. Typed in, or derived when both a weight and a volume yield are entered
- `active_minutes`, `passive_minutes` (total is computed)

**recipe_lines**
- `recipe_id`, `ingredient_id`, `sub_recipe_id`, `free_text`, `group_label`, `sort_order`, `prep_note`, `optional`
- `qty_mode` (`exact`|`range`|`to_taste`|`pinch`|`unspecified`, the default), `qty_min`, `qty_max` (canonical g, ml or count)
- `entered_unit`, `display_override`
- `CHECK (num_nonnulls(ingredient_id, sub_recipe_id) <= 1)`; neither set = free-text line

**steps:** `recipe_id`, `sort_order`, `text` (markdown), `timer_minutes`, `is_passive`
**tags:** `name` (unique, lowercase), `color`; **recipe_tags** joins them. Optional namespaces (`cuisine:italian`) group for display only.
**images:** `recipe_id`, `file_path`, `thumb_path`, `caption`, `sort_order` (the first is the cover)
**settings:** key/value: unit system, currency, rounding tolerance, ladder thresholds, range costing, exact-value precision, theme

## Verified ingredients
- Seed about 30 common ingredients (up to 100 later) with density, each-weight, category and a source cited in `notes`. They load unverified.
- Re-seeding inserts only new `seed_key`s and never overwrites.
- Ingredients an admin creates are verified immediately. Others' start unverified, and become unverified again when they change them.
- **Mark unverified** undoes it.
- Only an admin's **Verify** action verifies (on each row, detail view, and inline where it appears). Editing doesn't; the form offers **Save & verify**. No "verify all".
- Unverified data is still used, and results from it are amber.

## Units
- Store once, canonically: g, ml or count. Display converts; editing never accumulates rounding error. Remember the entered unit.
- US volumes: tsp 5 ml, tbsp 15 ml, cup 240 ml (16 tbsp).
- Display unit priority: line override → ingredient default unit → ingredient system → global setting. A recipe-page toggle (Metric / Imperial / Ingredient defaults) overrides temporarily without saving.
- Imperial volume: under 1 tsp: 1/8, 1/4, 1/2, 3/4 tsp; then tsp; tbsp from 3 tsp; cups from 4 tbsp (configurable); optional quarts/gallons for large liquids.
- Imperial weight: oz below 16 oz, then lb + oz.
- Metric: ml→l and g→kg at 1000; optional 5/15 ml spoons for spices.
- Rounding: snap imperial to all eighths plus ⅓ and ⅔ within 5% (relative, configurable), shown as ½ ¼ ⅓. So 6 tbsp = ⅜ cup and 250 ml = 1 cup, but 5 tbsp stays 5 tbsp. If none is close, step down a unit before using decimals. Metric: whole grams over 10 g, one decimal below.
- Ranges convert together into one unit; scaling affects both ends.
- Weight↔volume needs density. Count↔weight needs `each_weight_g`. If missing, never guess: show the entered unit and say what to add.

**Exact values**
- When the display differs from the exact value, hover shows it in a simple tooltip (e.g. `0.87423 cup`), plus canonical and entered values. Default 5 significant digits.
- Touch: tap or long-press opens a popover; tap outside dismisses.
- Focusable, with `aria-describedby`.
- Applies everywhere: recipe, scaled amounts, both range ends, sub-recipe lines, shopping list, costs.

**Parser:** `1-2 tbsp olive oil, divided` fills quantity, range, unit, ingredient and prep note. Of "1/4 cup/60 ml", the first is kept. Sites' 0.33 cup is read as ⅓.

## Sub-recipes
- A line can point at another recipe; `scale = used / yield`, in the yield's kind.
- Nesting is allowed, resolved recursively with a depth limit. Block cycles on save.
- Parent view links to the sub-recipe and can expand it inline with scaled amounts.
- Show "used in N recipes" on every recipe.
- Time: parent's own, plus an optional total including scaled sub-recipe times.
- Shopping list flattens to raw ingredients. Everything in an optional sub-recipe is optional.

## Cost
- Line = canonical quantity × `price_per_base`, converting with density or each-weight as needed.
- Sub-recipe line = quantity × (batch cost / yield).
- Ranges show low–high, or midpoint (setting).
- Total and per serving, computed on read, never stored. Updates live when scaled.
- "To taste" and "pinch" are excluded and not flagged. Optional lines are excluded or shown separately.
- Any unpriceable line makes the cost a red lower bound: `$8.20+ (incomplete)`. Red beats amber.

| Problem | Message |
|---|---|
| No price | "Missing price: Butter" (links to ingredient) |
| Unavailable at the selected store | "Unavailable at Pasadena: Butter" |
| Conversion needs density | "Missing density: Flour" |
| No quantity on an ingredient line | "No quantity: Olive oil" |
| Sub-recipe incomplete or no yield | Drill-down naming the sub-recipe and cause |
| No servings | Total shows; "Set servings to see cost per serving" |
| Unverified ingredient (amber) | "Uses unverified data: Olive oil" |

- Tapping or hovering the flag lists issues with quick-fix links. An uncomputable line cell shows a red "-" with the reason.
- Library: red dot on incomplete cards, incomplete marked when sorting or filtering by cost, "hide incomplete cost" filter.
- Ingredient view: "Missing prices" list ordered by number of recipes affected.

## UI
- Touch targets ≥ 44 px, nothing hover-only. Bottom nav on phones (Recipes, Ingredients, Shopping, Settings), sidebar on desktop. Dark is the default theme; light is available in settings.
- **Library:** grid (1–2 columns phone, 3–5 desktop) with cover, title, total time, cost per serving, tags. Instant search over title, ingredients, notes. Tag filters: AND (default), OR, exclude, live counts. Also filter by total/active time, favorite, rating, max cost, and ingredients used (several, all of them needed). Sort by recent, title, time, rating, cost. Filter state in URL. Filters in a bottom sheet on phones, sidebar on desktop. Lazy `srcset` images.
- **Recipe:** photo gallery, tags, rating, active/passive/total time, servings scaler (×0.5, ×1, ×2, custom), unit toggle, cost, grouped ingredients, numbered steps with tap-to-start timers, "used in".
- **Adding to the shopping list:** a dialog lists what the recipe needs. Needed things start ticked; optional things and staples are shown unticked, one tap to add.
- **Cook mode:** large text, screen wake lock, check off steps, multiple timers.
- **Editor:** document-like inline editing. Row: qty, to-qty, unit, ingredient-or-recipe autocomplete, prep note. Create an ingredient inline from just a name. Touch drag to reorder, tag create/autocomplete, camera or gallery upload (drag-and-drop on desktop), autosave with drafts and undo that never corrupts the saved version.
- **Ingredients:** sortable table (cards on phones) with name, category, price, density, default unit, used-in count; inline editing; "Needs data" and "Unverified" filters; click to see recipes using it.

## Security and deployment
- **Accounts:** a username and password (Argon2), added on the command line only. Without any, there is no login and everyone can do everything. "Keep me logged in" keeps the cookie for 180 days, otherwise until the browser closes. Hashed tokens in `sessions`, at most 10 wrong passwords in 15 minutes. Steps in `docs/HOSTING.md`.
- **Who may do what:** everyone who is logged in sees all recipes and ingredients, and can add both. A recipe or ingredient is changed only by whoever added it or an admin. Only admins verify, merge and delete ingredients, switch or edit stores, change settings and tags, and see backups. Everyone has their own shopping list.
- Multi-stage Dockerfile; Axum serves the API and built frontend on one port.
- Compose: `app` + `postgres`, `restart: unless-stopped`, app bound to `${APP_BIND:-127.0.0.1}:3000` (`0.0.0.0` for phone access on the home network), database not published, everything persisted under `./data`.
- For now: runs on my PC, used from my phone over the home network by plain HTTP. Later: my Linux server behind an HTTPS proxy, on a subdomain I own. Service worker, full PWA install and wake lock need HTTPS, so they only work after that move. Login must exist before then.
- Run SQLx migrations on startup. Update with `git pull && docker compose up -d --build`.
- Nightly `pg_dump` plus images to `data/backups/`, keep 14. "Download backup" button (zip). Ship `pg_dump` matching the Postgres major version. Document restore. Offsite copy optional.

## Scope
**MVP:** login; ingredient and recipe CRUD (steps, times, servings, notes, photos); inline ingredient creation; sub-recipes; tags; library search and filters; units, ranges, scaling; cost with flags; exact-value popovers; verification; PWA install; Docker + backups.

**v1:** shopping list (combine like items across units, group by category, synced check-off); URL import via schema.org JSON-LD with a mandatory review screen; cook mode; export (Markdown, JSON, PDF); print view; duplicate recipe; merge duplicate ingredients; tag management.

**Later:** meal planner, cook log, version history, pantry, nutrition, price history, allergen flags, baker's percentages, offline reading, read-only share links, per-ingredient yield %.

## Build order after setup
1. Unit engine, table-tested at every boundary (3 tsp, 4 tbsp, 15.9 oz, 16 oz), rounding, ranges, missing density, exact-value round trip.
2. Login, remaining schema and CRUD, parser.
3. Library.
4. Recipe view and editor, sub-recipes, cost.
5. Finish ingredient manager.
6. Ship: HTTPS, backups and a restore test, PWA, real-phone pass.
7. v1 features.

## MVP done when, from my phone, I can
1. Log in at my address and install to the home screen.
2. Add a recipe, creating ingredients on the fly.
3. Enter "1-2 tbsp butter" and see it stored, scaled and shown in either system.
4. See 6 tbsp as 3/8 cup, and 2 cups flour as about 240 g.
5. Use my dough and sauce in a pizza, with scaling and cost rolling up.
6. See cost per serving, with a clear warning if prices are missing.
7. Tag it, attach a camera photo, set active and passive time.
8. Find it by combining tags and text.
9. Tap or hover a rounded amount and see the exact value.
10. Filter to Unverified and verify a starter ingredient.
11. Save an untitled recipe, a line with no quantity and an unpriced ingredient without errors.
12. Redeploy with one command and find the nightly backup.
