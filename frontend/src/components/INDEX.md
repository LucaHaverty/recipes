# Shared components and hooks

Check here before making a new one. Prefer adding a variant. All of these are on `/styleguide`.

## Primitives (`components/ui`)

- `Button`: `variant` default, primary (one per view), ghost. `size` md, icon (needs `aria-label`). `busy`.
- `Field`: labelled text input. `hideLabel`, `error`.
- `Select`, `TextArea`: the same frame around a native select (pass `<option>`s) or a growing text box.
- `Segmented`: pick one of a few visible options.
- `Panel`: titled bordered block. Edit button goes in `action`. Children own their padding.
- `Message`: stands in for empty or failed content. `tone` empty, error. Offer the next step in `action`.
- `Skeleton`: loading line. `width` full, half, third.
- `Hint`: text with a tooltip on hover, focus and tap.
- `Flag`: icon and text. `tone` missing (red), unverified (amber).
- `Tag`: tag pill.

## Compositions (`components`)

- `Quantity`: rounded amount, with the exact value in a `Hint` when they differ.
- `IngredientRow`, `IngredientRowSkeleton`: one recipe line inside a `<ul>`.
- `IngredientRowEditor`: the same line while being edited.
- `CostSummary`: total, per serving and issues. A `missing` issue turns it into a red "+" lower bound.
- `RecipeCard`, `RecipeCardSkeleton`: library card.

## Data hooks (`lib/api`)

- `ingredients.ts`: `useIngredients`, `useSaveIngredient` (creates without an `id`), `useVerifyIngredient`,
  `useDeleteIngredient`. Copy this file for the next resource.

## Helpers (`lib`)

- `number.ts`: `parseNumber` (typed text), `formatNumber`, `formatMoney`.
- `units/units.ts`: `units` (kind and factor of each unit), `unitNames`.

## Showing a state on the styleguide

`data-show="hover"` or `data-show="focus"` holds that state open.
