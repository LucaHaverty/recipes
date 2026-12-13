# Recipe Manager: setup brief (for the Claude agent)

Set up this repo so future sessions use as few tokens as possible while producing a distinctive, modern UI. Keep everything you write short.

First, copy the "Product spec" part into `docs/SPEC.md`. Later sessions read only the sections they need.

## 0. Ask first, then wait
1. 3–5 sites or screenshots I like, and why.
2. Public behind Caddy (or my existing proxy), or Tailscale/WireGuard only? Which domain?
3. Fraction snapping: include all eighths (proposed, so 6 tbsp shows as 3/8 cup)? What tolerance?
4. Can a sub-recipe have its own density, so a parent can use it by weight or volume?

Already decided: single user, at most 300 recipes, mobile-first, no public pages (no SEO), Docker on my Linux server, single-password login.

## 1. Stack
- Backend: Rust, Axum, SQLx, Postgres.
- Frontend: TypeScript (strict), React, Vite, Tailwind, shadcn/Radix (restyled), `vite-plugin-pwa`.
- Types: generate TS from Rust (`utoipa` or `ts-rs`). Never hand-write API types.
- Images: `image` + `webp` crates; thumbnail and full size, WebP, on disk.
- Use current stable versions and commit lockfiles.

## 2. Structure
```
backend/src/{routes,domain,db,shared}/   domain: costing, subrecipes, shopping
backend/migrations/
backend/seed/ingredients.json
frontend/src/components/ui/     primitives
frontend/src/components/        shared compositions + INDEX.md
frontend/src/features/<name>/   feature code
frontend/src/lib/units/         pure TS: conversion, ladder, rounding, parser
frontend/src/styles/tokens.css
frontend/e2e/
docs/{SPEC.md,DESIGN.md,HOW_TO_RUN.md}
scripts/check
data/                           git-ignored: postgres/, images/, backups/
Dockerfile, docker-compose.yml
```

Logic ownership (implement each rule once):
- Rust: stored canonical values, price normalization, costing, sub-recipe expansion, cycle checks, shopping list.
- TS: display units, ladder, rounding, line parsing, live scaling (multiply server results by the scale factor).
- Both need unit factors. Test both against one shared fixture file.

## 3. CLAUDE.md (under 80 lines)
Include commands, folder map, and these rules:
- Check `components/INDEX.md` before creating a component or hook. Prefer adding a variant.
- Features import from `ui/`, `components/` and `lib/`, never from other features.
- Tokens only: no raw hex or one-off spacing.
- New shared components go in `INDEX.md` and `/styleguide`.
- Never weaken or delete a test to pass it. Tell me instead.
- Bugs: failing test first, then fix.
- Read only the files you need. Reply briefly.
- Follow `docs/DESIGN.md` for any UI work.
- No user-entered field is ever required.

## 4. Enforcement and testing
- Lint: ESLint with import boundaries, `clippy -D warnings`, `knip`, `jscpd`.
- Tests: `cargo nextest` + `sqlx::test` (most behavior), Vitest (tricky logic), Playwright (5–10 critical flows at 375 px and desktop, plus screenshots of `/styleguide` and key screens).
- `scripts/check`: format, lint, types, affected tests. One line on success, only failures otherwise, capped output. `scripts/check --all` runs everything.
- Add a Claude Code Stop hook running `scripts/check` that cannot loop on repeated failure.
- CI runs `scripts/check --all`.
- Run tests as scripts. Don't browse the app manually to verify.

## 5. Design (before any feature)
1. Propose 3 distinct directions from my references, using real recipe content. I pick one.
2. Write `docs/DESIGN.md` (under 60 lines): tokens, type, spacing, motion, bans.
3. Default bans: gradient washes, identical rounded cards everywhere, all-caps eyebrow labels, fade-in on every section, stock shadcn look.
4. Build `/styleguide` with all states (hover, focus, loading, empty, error), responsive, light and dark. Include the quantity popover, red and amber flags, recipe card and ingredient row. Iterate until I approve.
5. Use the frontend-design skill if available.

## 6. Prove it
Deploy a hello-world container early. Then build **ingredients** end to end: migration, seed, API, types, list/edit UI, Verify button, tests. All later features copy this pattern. Don't expose it publicly before login exists. `scripts/check --all` must pass.

## 7. Write `docs/HOW_TO_RUN.md` for me
Under 50 lines, advice only, no project explanation. First check the current Claude Code docs for model names, effort levels and commands. Cover:
- A table of task → model → effort. Starting point:

| Task | Model | Effort |
|---|---|---|
| Architecture, design direction | Opus | high |
| Large or unclear feature | `opusplan` | medium |
| Routine feature following a pattern | Sonnet | medium |
| Copy, renames, small styling | Sonnet or Haiku | low |
| Bug that survived 2 attempts | Opus | high or xhigh |
| Huge multi-session work (rare) | Fable | ask me first |

- When to `/clear`, `/compact`, and check `/usage` and `/context`.
- 3 example prompts: feature, bug, UI tweak.
- When to start a new session or step up a model.
- Habits that waste usage (vague asks, long sessions, agent teams, constant screenshots).

## Done when
I've approved the design, ingredients work, checks pass, and `HOW_TO_RUN.md` exists. Then stop.

---

# Product spec (copy to `docs/SPEC.md`)

A personal recipe manager: a growing ingredient database, tags, sub-recipes, unit conversion, cost tracking and visual search. Used mostly on a phone in the kitchen.

## Principles
- **Everything is optional.** Saving never fails for missing data; flag it instead. All columns except ids and timestamps are nullable (`Option<T>` in Rust). Fallbacks: "Untitled recipe", "Unnamed ingredient".
- **Flags:** red = missing data makes a result incomplete; amber = uses unverified data; none = fine. Always icon + text, never color alone. Flag only what affects a visible result.
- **Rounded for reading, exact on demand.**
- Tags only, no folders.

Non-goals: multi-user, sharing, public pages, native apps, scale beyond a few thousand recipes, nutrition (for now).

## Data model
Postgres. Quantities and prices are `double precision`. All tables have ids; main records have `created_at`/`updated_at`.

**ingredients**
- `name` (unique when set), `aliases` (jsonb; used in search and autocomplete), `category` (grocery section), `notes`
- `density_g_per_ml`, `each_weight_g`
- `default_unit_system` (`metric`|`imperial`|`auto` = global setting), `default_unit` (hard override)
- `price`, `price_per_amount`, `price_per_unit` (g, ml, kg, l, oz, lb, each), `price_per_base` (derived and stored: per g, ml or each)
- `verified`, `verified_at`, `source` (`seed`|`user`), `seed_key`

**recipes**
- `title`, `description`, `notes` (markdown), `source` (URL or book), `rating`, `is_favorite`
- `servings`, `servings_unit` ("cookies", "loaf")
- `yield_qty` (canonical), `yield_kind` (`weight`|`volume`|`count`): used when another recipe includes this one
- `active_minutes`, `passive_minutes` (total is computed)

**recipe_lines**
- `recipe_id`, `ingredient_id`, `sub_recipe_id`, `free_text`, `group_label`, `sort_order`, `prep_note`, `optional`
- `qty_mode` (`exact`|`range`|`to_taste`|`pinch`|`unspecified`, the default), `qty_min`, `qty_max` (canonical g, ml or count)
- `entered_unit`, `display_override`
- `CHECK (num_nonnulls(ingredient_id, sub_recipe_id) <= 1)`; neither set = free-text line

**steps:** `recipe_id`, `sort_order`, `text` (markdown), `timer_minutes`, `is_passive`
**tags:** `name` (unique, lowercase), `color`; **recipe_tags** joins them. Optional namespaces (`cuisine:italian`) group for display only.
**images:** `recipe_id`, `file_path`, `thumb_path`, `is_cover`, `caption`, `sort_order`
**settings:** key/value: unit system, currency, rounding tolerance, ladder thresholds, range costing, exact-value precision, theme

## Verified ingredients
- Seed about 30 common ingredients (up to 100 later) with density, each-weight, category and a source cited in `notes`. They load unverified.
- Re-seeding inserts only new `seed_key`s and never overwrites.
- Ingredients I create are verified immediately.
- Only my **Verify** action verifies (on each row, detail view, and inline where it appears). Editing doesn't; the form offers **Save & verify**. No "verify all".
- Unverified data is still used, and results from it are amber.

## Units
- Store once, canonically: g, ml or count. Display converts; editing never accumulates rounding error. Remember the entered unit.
- US volumes: tsp 5 ml, tbsp 15 ml, cup 240 ml (16 tbsp).
- Display unit priority: line override → ingredient default unit → ingredient system → global setting. A recipe-page toggle (Metric / Imperial / Ingredient defaults) overrides temporarily without saving.
- Imperial volume: under 1 tsp: 1/8, 1/4, 1/2, 3/4 tsp; then tsp; tbsp from 3 tsp; cups from 4 tbsp (configurable); optional quarts/gallons for large liquids.
- Imperial weight: oz below 16 oz, then lb + oz.
- Metric: ml→l and g→kg at 1000; optional 5/15 ml spoons for spices.
- Rounding: snap imperial to common fractions within tolerance, show as ½ ¼ ⅓. If none is close, step down a unit before using decimals. Metric: whole grams over 10 g, one decimal below.
- Ranges convert together into one unit; scaling affects both ends.
- Weight↔volume needs density. Count↔weight needs `each_weight_g`. If missing, never guess: show the entered unit and say what to add.

**Exact values**
- When the display differs from the exact value, hover shows it (e.g. `0.87423 cup`), plus canonical and entered values. Default 5 significant digits.
- Touch: tap or long-press opens a popover; tap outside dismisses.
- Focusable, with `aria-describedby`.
- Applies everywhere: recipe, scaled amounts, both range ends, sub-recipe lines, shopping list, costs.

**Parser:** `1-2 tbsp olive oil, divided` fills quantity, range, unit, ingredient and prep note.

## Sub-recipes
- A line can point at another recipe; `scale = used / yield`, in the yield's kind.
- Nesting is allowed, resolved recursively with a depth limit. Block cycles on save.
- Parent view links to the sub-recipe and can expand it inline with scaled amounts.
- Show "used in N recipes" on every recipe.
- Time: parent's own, plus an optional total including scaled sub-recipe times.
- Shopping list flattens to raw ingredients.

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
| Conversion needs density | "Missing density: Flour" |
| No quantity on an ingredient line | "No quantity: Olive oil" |
| Sub-recipe incomplete or no yield | Drill-down naming the sub-recipe and cause |
| No servings | Total shows; "Set servings to see cost per serving" |
| Unverified ingredient (amber) | "Uses unverified data: Olive oil" |

- Tapping or hovering the flag lists issues with quick-fix links. An uncomputable line cell shows a red "-" with the reason.
- Library: red dot on incomplete cards, incomplete marked when sorting or filtering by cost, "hide incomplete cost" filter.
- Ingredient view: "Missing prices" list ordered by number of recipes affected.

## UI
- Touch targets ≥ 44 px, nothing hover-only. Bottom nav on phones (Recipes, Ingredients, Shopping, Settings), sidebar on desktop. Dark mode follows system.
- **Library:** grid (1–2 columns phone, 3–5 desktop) with cover, title, total time, cost per serving, tags. Instant search over title, ingredients, notes. Tag filters: AND (default), OR, exclude, live counts. Also filter by total/active time, favorite, rating, max cost, "uses ingredient". Sort by recent, title, time, rating, cost. Filter state in URL. Filters in a bottom sheet on phones, sidebar on desktop. Lazy `srcset` images.
- **Recipe:** photo gallery, tags, rating, active/passive/total time, servings scaler (×0.5, ×1, ×2, custom), unit toggle, cost, grouped ingredients, numbered steps with tap-to-start timers, "used in".
- **Cook mode:** large text, screen wake lock, check off steps, multiple timers.
- **Editor:** document-like inline editing. Row: qty, to-qty, unit, ingredient-or-recipe autocomplete, prep note. Create an ingredient inline from just a name. Touch drag to reorder, tag create/autocomplete, camera or gallery upload (drag-and-drop on desktop), autosave with drafts and undo that never corrupts the saved version.
- **Ingredients:** sortable table (cards on phones) with name, category, price, density, default unit, used-in count; inline editing; "Needs data" and "Unverified" filters; click to see recipes using it.

## Security and deployment
- Argon2 password hash and session secret from env vars; session cookie; login rate limiting; HTTPS.
- Multi-stage Dockerfile; Axum serves the API and built frontend on one port.
- Compose: `app` + `postgres`, `restart: unless-stopped`, app bound to `127.0.0.1:3000`, database not published, everything persisted under `./data`.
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
