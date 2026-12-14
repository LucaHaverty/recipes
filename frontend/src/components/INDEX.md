# Shared components and hooks

Check here before making a new one. Prefer adding a variant. All of these are on `/styleguide`.

## Primitives (`components/ui`)

- `Button`: `variant` default, primary (one per view), ghost. `size` md, icon (needs `aria-label`). `busy`.
- `Field`: labelled text input. `hideLabel`, `error`.
- `Select`, `TextArea`: the same frame around a native select (pass `<option>`s) or a growing text box.
- `Checkbox`: native checkbox with a 44 px label.
- `ConfirmButton`: first press asks, second does it. For deleting.
- `Segmented`: pick one of a few visible options.
- `Sheet`: bottom sheet on phones, dialog on bigger screens, opened by `trigger`. `done` closes it, or give it an `action` button.
- `Combobox`: text box with suggestions. Anything else can still be typed.
- `Panel`: titled bordered block. Edit button goes in `action`. Children own their padding.
- `Message`: stands in for empty or failed content. `tone` empty, error. Offer the next step in `action`.
- `Skeleton`: loading line. `width` full, half, third.
- `Hint`: text with a tooltip on hover, focus and tap.
- `Flag`: icon and text. `tone` missing (red), unverified (amber).
- `Tag`: tag pill. `TagToggle`: the same as a filter, off, on or not. `Picked`: something chosen, which a press removes.
- `LinkButton` (in `Button`): a link that looks like a button.

## Compositions (`components`)

- `ErrorText`: why the last action failed, or nothing.
- `ShoppingAmounts`: how much of a shopping item is needed.
- `StorePicker`: switches the store whose prices are used app-wide.
- `Quantity`: rounded amount, with the exact value in a `Hint` when they differ.
- `IngredientRow`, `IngredientRowSkeleton`: one recipe line inside a `<ul>`.
- `IngredientRowEditor`: the same line while being edited.
- `DragHandle`: drag or arrow keys to reorder a list's rows.
- `QuickAdd`: text box that adds a line on Enter, or many on paste.
- `Rating`: five stars. Without `onChange` it only shows them.
- `Markdown`: formatted notes and steps.
- `TimerBar`, `TimerButton`: kitchen timers that follow you between pages.
- `CostSummary`: total, per serving and issues, each with an optional fix button. A `missing` issue turns it into a red "+" lower bound.
- `RecipeCard`, `RecipeCardSkeleton`: library card.

## Data hooks (`lib/api`)

- `change.ts`: `useChange` wraps every save and refreshes the whole screen after it.
- `ingredients.ts`: list, save (creates without an `id`), set price, verify or unverify, delete.
- `recipes.ts`: list, one, save, delete, rate, favorite, upload a photo.
- `backups.ts`: status of daily backups, download link.
- `import.ts`: read a recipe from another site.
- `session.ts`: `useViewer` (who is logged in, `admin`, `canEdit`), log in, log out.
- `shopping.ts`: list (refreshed every 5 s), add, what a recipe needs, add a recipe, check off, remove.
- `tags.ts`: list, rename or merge, delete.
- `settings.ts`: `useSettings`, `useChangeSettings`, `useStores`, `useStoreName`, save and delete a store.

## Helpers (`lib`)

- `number.ts`: `parseNumber` (typed text), `formatNumber`, `formatMoney`.
- `recipe.ts`: amount, cost, time and title as text. `showCost` adds the exact value for `Quantity`.
- `units/display.ts`: canonical amount to text. `units/parse.ts`: typed line to amount.
- `units/fraction.ts`: read and write "1 1/2". `list.ts`: move or replace in a list.
- `match.ts`: find or suggest an ingredient or recipe by name.
- `useUrlState.ts`: filters and views kept in the address. Use it instead of `useSearchParams`.
- `stored.ts`: a value kept in this browser and shared. `timers.ts` is built on it.
- `units/units.ts`: `units` (kind and factor of each unit), `unitNames`.

## Showing a state on the styleguide

`data-show="hover"` or `data-show="focus"` holds that state open.
