# Design: Workbench

A personal tool. Bordered panels, plain text, and a pencil wherever something can be edited.
Picked from three directions on 2026-12-13. The look lives in `tokens.css` and `components/ui`, so a
restyle should never touch a feature.

## Principles
- Reading comes first. Edit controls stay out of the way until the pencil is tapped, then edit in place.
- Amounts are the most important text on a recipe: semibold, in their own column, left-aligned.
- Say what is missing and link to the fix. Never block a save.
- If a screen works without an element, leave it out.

## Color
- Dark is the default, light is a setting. Every token holds both through `light-dark()`.
- Surfaces step up: `bg` (page), `surface` (panel), `raised` (panel header), `control` (button).
- `accent` (blue) means "you can tap this": links, focus, current page. `primary` is for one main action per view.
- `danger` (red) and `warn` (amber) are only for flags and errors, always with an icon and words.
- `inverse` is for tooltips and the selected segment.
- Lines: `line` separates content, `edge` outlines inputs (3:1 contrast).

## Type
- IBM Plex Sans, self-hosted, with real ⅓ and ⅛ glyphs. Weights 400, 500 and 600.
- `text-sm` 14 for flags and help, `text-base` 16 for everything else, `text-lg` 19 for card and section titles, `text-title` 30 for one page title.
- Sentence case everywhere. Numbers in columns use `tabular-nums`.

## Space and shape
- Tailwind's 4 px scale. Panels pad 16, gaps between panels 16 on phones and 24 on desktop.
- Touch targets are 44 px (`h-11`). Rows are at least 48 px (`min-h-12`).
- `rounded-sm` 6 for controls, `rounded-md` 8 for panels, `rounded-full` for tags only.
- No shadows, except on popovers.

## Layout
- Phones: one column, bottom nav. Order on a recipe: title, photo, scale and units, ingredients, cost, steps.
- Desktop (`lg`, 1024 up): top bar. Recipe is steps, ingredients, then a narrow column for photo, time, cost and tags.

## Motion
- Only in response to an action, 120 ms, color and opacity only. Nothing moves on load or scroll.
- Off under `prefers-reduced-motion`.

## Banned
- Gradients, glass, glow, decorative icons or emoji.
- Cards inside panels, or panels around a single value. Use a line or space instead.
- All-caps labels, small labels above headings, middle dots between facts. Write "25 min active, 1 h 55 min total".
- Fade-in on sections, hover movement, anything that needs hover to be found.
- Stock shadcn look: no `zinc`, no `shadow-sm` cards, no unmodified copies.
- Raw hex, arbitrary Tailwind values and colors outside `tokens.css`. ESLint rejects them.

## States
Every component that loads, fails or can be empty has those states in `/styleguide`. Loading keeps the
final size. Errors say what happened and what to do. Empty states name the first action.
