import { describe, expect, test } from "vitest";
import type { CostedLine } from "@/lib/api/types/CostedLine";
import type { RecipeDetail } from "@/lib/api/types/RecipeDetail";
import {
  addLines,
  addSteps,
  emptyDraft,
  findErrors,
  findMinutes,
  type LineDraft,
  toDraft,
  toInput,
} from "./draft";

const none = () => undefined;
const lines = (text: string) => toInput(addLines(emptyDraft, text), none).lines;

describe("pasting", () => {
  test("a whole ingredient list, with groups", () => {
    const found = lines(`For the sauce:
      1-2 tbsp olive oil, divided
      2 pints tomatoes
      salt, to taste
      Dough:
      3 cloves garlic (optional)`);
    expect(found).toMatchObject([
      {
        group_label: "For the sauce",
        qty_mode: "range",
        qty_min: 1,
        qty_max: 2,
        entered_unit: "tbsp",
        name: "olive oil",
        prep_note: "divided",
        link: true,
      },
      { qty_mode: "exact", qty_min: 4, entered_unit: "cup", name: "tomatoes" },
      { qty_mode: "to_taste", qty_min: null, name: "salt" },
      { group_label: "Dough", qty_min: 3, entered_unit: "clove", name: "garlic", optional: true },
    ]);
  });
  test("steps lose their numbering and gain timers", () => {
    const { steps } = addSteps(emptyDraft, "1. Mix.\n\nStep 2: Bake for 25 to 30 minutes\n3) Eat");
    expect(steps.map((s) => [s.text, s.timer])).toEqual([
      ["Mix.", ""],
      ["Bake for 25 to 30 minutes", "25"],
      ["Eat", ""],
    ]);
  });
  test.each([
    ["Rest 1.5 hours", "90"],
    ["Simmer 20-minute", "20"],
    ["Add 5 eggs", ""],
    ["Whip 2 min", "2"],
  ])("%j has a timer of %j", (step, minutes) => {
    expect(findMinutes(step)).toBe(minutes);
  });
});

const line: CostedLine = {
  recipe_id: 1,
  ingredient_id: 4,
  sub_recipe_id: null,
  free_text: null,
  name: "Butter",
  group_label: null,
  prep_note: null,
  optional: null,
  qty_mode: "exact",
  qty_min: 80,
  qty_max: null,
  entered_unit: "cup",
  display_override: null,
  density_g_per_ml: null,
  each_weight_g: null,
  is_liquid: null,
  default_unit: null,
  default_unit_system: null,
  cost: null,
  issues: [],
  batches: null,
};
const recipe: RecipeDetail = {
  id: 1,
  title: "Toast",
  description: null,
  notes: null,
  source: null,
  rating: null,
  is_favorite: null,
  servings: 2,
  servings_unit: null,
  yield_qty: 900,
  yield_kind: "weight",
  yield_unit: "g",
  density_g_per_ml: 0.9375,
  active_minutes: 5,
  passive_minutes: null,
  tags: ["quick"],
  images: [],
  created_at: "",
  updated_at: "",
  created_by: null,
  author: null,
  cost: {
    total: { low: 0, high: 0 },
    per_serving: null,
    optional: null,
    incomplete: false,
    issues: [],
    active_minutes: 5,
    passive_minutes: 0,
  },
  lines: [
    line,
    { ...line, group_label: "Top", qty_mode: "pinch", qty_min: null, entered_unit: null },
  ],
  steps: [{ text: "Toast it", timer_minutes: 2.5, is_passive: null }],
  used_in: [],
};

describe("editing a saved recipe", () => {
  test("shows kitchen fractions and both ways to measure the yield", () => {
    const draft = toDraft(recipe);
    expect((draft.rows[0] as LineDraft).min).toBe("1/3");
    expect([draft.yieldAmount, draft.yieldUnit, draft.yieldOther]).toEqual(["900", "g", "4"]);
  });
  test("saving without changes keeps every value", () => {
    const input = toInput(toDraft(recipe), none);
    expect((input.lines[0]?.qty_min ?? 0) * 240).toBeCloseTo(80, 10);
    expect(input.lines[0]).toMatchObject({
      ingredient_id: 4,
      entered_unit: "cup",
      group_label: "",
    });
    expect(input.lines[1]).toMatchObject({ qty_mode: "pinch", group_label: "Top" });
    expect(input.density_g_per_ml).toBeCloseTo(0.9375, 10);
    expect(input).toMatchObject({
      yield_amount: 900,
      yield_unit: "g",
      servings: 2,
      tags: ["quick"],
    });
    expect(input.steps).toEqual([{ text: "Toast it", timer_minutes: 2.5, is_passive: false }]);
  });
});

test("only boxes that cannot be read are errors", () => {
  const draft = addLines({ ...emptyDraft, servings: "a few", active: "1 1/2" }, "pinch of salt");
  expect([...findErrors(draft).keys()]).toEqual(["servings"]);
});

test("typed names link to what they match, unless kept as text", () => {
  const draft = addLines(emptyDraft, "2 cups Dough");
  const find = () => ({ kind: "recipe", id: 9 }) as const;
  expect(toInput(draft, find).lines[0]).toMatchObject({ sub_recipe_id: 9, ingredient_id: null });
  const plain = { ...draft, rows: draft.rows.map((row) => ({ ...row, plain: true })) };
  expect(toInput(plain, find).lines[0]).toMatchObject({ sub_recipe_id: null, link: false });
});
