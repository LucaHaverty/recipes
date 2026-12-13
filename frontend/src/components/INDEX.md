# Shared components and hooks

Check here before making a new one. Prefer adding a variant. All of these are on `/styleguide`.

## Primitives (`components/ui`)

- `Button`: `variant` default, primary (one per view), ghost. `size` md, icon (needs `aria-label`). `busy`.
- `Field`: labelled text input. `hideLabel`, `error`.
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

## Showing a state on the styleguide

`data-show="hover"` or `data-show="focus"` holds that state open.
