import { describe, expect, test } from "vitest";
import type { RecipeSummary } from "@/lib/api/types/RecipeSummary";
import {
  applyFilters,
  countTags,
  cycleTag,
  type Filters,
  groupTags,
  noFilters,
  quickTags,
  readFilters,
  toggleTag,
  writeFilters,
} from "./filters";

let next = 0;
type Extra = { cost?: number; minutes?: number; incomplete?: boolean; uses?: number[] };
function recipe(title: string | null, tags: string[], extra: Extra = {}): RecipeSummary {
  next += 1;
  const cost = { low: extra.cost ?? 0, high: extra.cost ?? 0 };
  return {
    id: next,
    title,
    tags,
    description: null,
    notes: null,
    source: null,
    rating: null,
    is_favorite: null,
    servings: null,
    servings_unit: null,
    yield_qty: null,
    yield_kind: null,
    yield_unit: null,
    density_g_per_ml: null,
    active_minutes: null,
    passive_minutes: null,
    images: [],
    created_at: `2026-01-0${next}`,
    updated_at: "",
    created_by: null,
    author: null,
    line_names: ["Salt"],
    ingredient_ids: extra.uses ?? [],
    cost: {
      total: cost,
      per_serving: null,
      optional: null,
      incomplete: extra.incomplete ?? false,
      issues: [],
      active_minutes: extra.minutes ?? 0,
      passive_minutes: 0,
    },
  };
}
const all = [
  recipe("Pizza", ["dinner", "italian"], { cost: 3, minutes: 90, uses: [7, 8] }),
  recipe("Crème brûlée", ["dessert"], { cost: 1, incomplete: true }),
  recipe("Soup", ["dinner", "quick"], { cost: 2, minutes: 20, uses: [7] }),
  recipe(null, []),
];
const titles = (filters: Partial<Filters>) =>
  applyFilters(all, { ...noFilters, ...filters }).map((r) => r.title);

describe("filters", () => {
  test.each<[Partial<Filters>, (string | null)[]]>([
    [{}, [null, "Soup", "Crème brûlée", "Pizza"]],
    [{ q: "creme" }, ["Crème brûlée"]],
    [{ q: "salt pizza" }, ["Pizza"]],
    [{ tags: ["dinner", "quick"] }, ["Soup"]],
    [{ tags: ["dessert", "quick"], any: true }, ["Soup", "Crème brûlée"]],
    [{ tags: ["dinner"], not: ["italian"] }, ["Soup"]],
    [{ time: 30 }, ["Soup"]],
    [{ uses: [7] }, ["Soup", "Pizza"]],
    [{ uses: [7, 8] }, ["Pizza"]],
    [{ cost: 2, costed: true }, [null, "Soup"]],
    [{ sort: "title" }, ["Crème brûlée", "Pizza", "Soup", null]],
    [{ sort: "time" }, ["Soup", "Pizza", "Crème brûlée", null]],
  ])("%j", (filters, expected) => {
    expect(titles(filters)).toEqual(expected);
  });

  test("an incomplete cost sorts after every complete one", () => {
    expect(titles({ sort: "cost" }).at(-1)).toBe("Crème brûlée");
  });

  test("survive the URL", () => {
    const filters: Filters = {
      q: "soup & bread",
      tags: ["a", "b"],
      any: true,
      not: ["c"],
      favorite: true,
      rating: 4,
      time: 30,
      active: 15,
      cost: 2.5,
      uses: [3, 4],
      costed: true,
      sort: "cost",
    };
    expect(readFilters(new URLSearchParams(writeFilters(filters).toString()))).toEqual(filters);
    expect(writeFilters(noFilters).toString()).toBe("");
  });
});

test("a tag cycles through included and excluded", () => {
  const on = cycleTag(noFilters, "x");
  const not = cycleTag(on, "x");
  expect([on.tags, on.not]).toEqual([["x"], []]);
  expect([not.tags, not.not]).toEqual([[], ["x"]]);
  expect(cycleTag(not, "x")).toEqual(noFilters);
});

test("a quick tag is on or off, and a press clears an excluded one", () => {
  const on = toggleTag(noFilters, "x");
  expect(on).toEqual({ tags: ["x"], not: [] });
  expect(toggleTag({ ...noFilters, ...on }, "x")).toEqual({ tags: [], not: [] });
  expect(toggleTag({ ...noFilters, not: ["x"] }, "x")).toEqual({ tags: [], not: [] });
});

test("quick tags put typed names first, then the most used, without empty ones", () => {
  const quick = (change: Partial<Filters>) => {
    const filters = { ...noFilters, ...change };
    return quickTags(all, countTags(all, filters), filters).map(({ tag }) => tag);
  };
  expect(quick({})).toEqual(["dinner", "dessert", "italian", "quick"]);
  expect(quick({ q: "Itál" })).toEqual(["italian", "dinner"]);
  expect(quick({ tags: ["italian"] })).toEqual(["dinner", "italian"]);
  expect(quick({ q: "brulee", tags: ["quick"] })).toEqual(["quick"]);
});

test("tags with a group are listed under it, after the plain ones", () => {
  const tags = ["cuisine:italian", "cuisine: thai", "quick", "diet:vegan", "a:", ":b"];
  expect(
    groupTags(tags.map((tag) => ({ tag }))).map(({ group, tags: members }) => [
      group,
      ...members.map((m) => `${m.tag}=${m.label}`),
    ]),
  ).toEqual([
    ["", "quick=quick", "a:=a:", ":b=:b"],
    ["cuisine", "cuisine:italian=italian", "cuisine: thai=thai"],
    ["diet", "diet:vegan=vegan"],
  ]);
  expect(groupTags([])).toEqual([]);
});

test("tag counts follow the other filters", () => {
  const count = (filters: Partial<Filters>) =>
    Object.fromEntries(
      countTags(all, { ...noFilters, ...filters }).map(({ tag, count: n }) => [tag, n]),
    );
  expect(count({})).toEqual({ dessert: 1, dinner: 2, italian: 1, quick: 1 });
  expect(count({ tags: ["italian"] })).toEqual({ dessert: 0, dinner: 1, italian: 1, quick: 0 });
  expect(count({ tags: ["italian"], any: true })["quick"]).toBe(1);
  expect(count({ not: ["dinner"] })["dinner"]).toBe(2);
});
