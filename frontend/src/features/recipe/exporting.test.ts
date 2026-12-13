import { expect, test } from "vitest";
import type { CostedLine } from "@/lib/api/types/CostedLine";
import type { RecipeDetail } from "@/lib/api/types/RecipeDetail";
import { toMarkdown } from "./exporting";

const line = {
  name: "Butter",
  free_text: null,
  ingredient_id: 1,
  group_label: null,
  prep_note: "soft",
  optional: true,
  qty_mode: "range",
  qty_min: 15,
  qty_max: 30,
  entered_unit: "tbsp",
} as CostedLine;

test("a recipe exports as plain Markdown", () => {
  const recipe = {
    title: "Toast",
    description: "Crisp.",
    servings: 2,
    servings_unit: null,
    active_minutes: 5,
    passive_minutes: null,
    source: null,
    tags: ["quick"],
    notes: null,
    lines: [
      line,
      {
        ...line,
        name: "Salt",
        group_label: "Top",
        qty_mode: "to_taste",
        prep_note: null,
        optional: null,
      },
    ],
    steps: [{ text: "Toast it", timer_minutes: null, is_passive: null }],
  } as unknown as RecipeDetail;
  expect(toMarkdown(recipe)).toBe(`# Toast

Crisp.

- Makes: 2 servings
- Active: 5 min
- Tags: quick

## Ingredients

- 1–2 tbsp Butter, soft (optional)

### Top

- To taste Salt

## Steps

1. Toast it
`);
});
