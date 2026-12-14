# Recipe Manager

Personal, single-user recipe app. Phone first, dark by default. Simple and functional beats polished.
Rust (Axum, SQLx, Postgres) + TypeScript (React, Vite, Tailwind, Radix).

## Docs: read only the section you need
- `docs/SPEC.md`: what to build. Find the heading with grep first.
- `docs/DESIGN.md`: follow it for any UI work.
- `docs/HOSTING.md`: running, passwords, HTTPS, backups and restoring.
- `frontend/src/components/INDEX.md`: every shared component and hook.

## Commands
- `scripts/check`: format, lint, types and tests for what changed. A Stop hook runs it for you.
- `scripts/check --all`: adds unused code, duplicates, build and Playwright. Run before calling a feature done.
- `docker compose up -d --build`: run the real app at http://localhost:3000 (data in `data/`).
- Add an account, when asked: `printf '%s\n' PASSWORD | docker compose exec -T app recipe-manager account add NAME`,
  with `--admin` after the name for an admin. Also `account list` and `account remove NAME`.
- Dev: `docker compose -f docker-compose.dev.yml up -d --wait`, then `cargo run` in `backend/` with
  `DATABASE_URL=postgres://postgres:dev@127.0.0.1:5433/postgres` and `npm run dev` in `frontend/`.
  Stop the Docker app first, as both use port 3000.
- Node version is in `.nvmrc`. `scripts/check` finds it through nvm; other npm commands need it on PATH.

## Map
- `backend/src/routes`: HTTP only. `domain`: costing, sub-recipes, shopping. `db`: queries. `shared`: config, errors.
- `backend/migrations`: never edit one that has been applied. `backend/tests`: API tests with `sqlx::test`.
- `frontend/src/app`: entry, routes, shell. `features/<name>`: one folder per feature.
- `frontend/src/components/ui`: primitives. `components`: shared compositions.
- Pattern to copy for a new feature: ingredients (`db/`, `routes/`, `tests/api/`, `lib/api/`, `features/`, `e2e/`).
- `frontend/src/lib`: no UI. `lib/units`: conversion, rounding, parser. `lib/api`: client and types.
- `frontend/src/styles/tokens.css`: every color, size and font.

## Who owns which logic (write each rule once)
- Rust: stored canonical values, price normalization, costing, sub-recipe expansion, cycle checks, shopping list.
- TypeScript: display units, rounding, line parsing, live scaling.
- Unit factors are needed by both. Test both against one shared fixture file.

## Rules
- Check `components/INDEX.md` before creating a component or hook. Prefer adding a variant.
- Features import from `ui/`, `components/` and `lib/`, never from other features.
- Tokens only: no raw hex or one-off spacing.
- New shared components go in `INDEX.md` and `/styleguide`.
- API types are generated from Rust by the backend tests (`#[ts(export)]`). Never hand-write them.
- Everyone may read everything. Handlers take `Admin` for what affects everyone, and check `check_edit`
  for recipes and ingredients. Add new routes to the list in `tests/api/accounts.rs`.
- No user-entered field is ever required. Save it and flag what is missing.
- Never weaken or delete a test to pass it. Tell me instead.
- Bugs: failing test first, then fix.
- Verify with scripts, not by browsing the app.
- Read only the files you need. Reply briefly.
