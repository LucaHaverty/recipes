import { expect, test } from "vitest";
import type { Ingredient } from "@/lib/api/types/Ingredient";
import { fromDraft, toDraft } from "./draft";
import { type Filter, filterIngredients, type Sort, sortIngredients } from "./filter";

const flour: Ingredient = {
  id: 1,
  name: "Flour",
  aliases: ["plain flour", "AP flour"],
  category: "Baking",
  notes: null,
  density_g_per_ml: 0.8877,
  each_weight_g: null,
  default_unit_system: null,
  default_unit: null,
  is_liquid: null,
  staple: null,
  created_by: null,
  store_id: 1,
  unavailable: null,
  used_in: 0,
  price: 1 / 3,
  price_per_amount: null,
  price_per_unit: "kg",
  price_per_base: 1 / 3000,
  verified: false,
};

test("untouched numbers keep their exact value, not the rounded one on screen", () => {
  const draft = { ...toDraft(flour), name: "Bread flour" };
  expect(draft.cupWeight).toBe("213");
  expect(draft.price).toBe("0.3333");
  const { input } = fromDraft(draft, flour);
  expect(input).toMatchObject({ name: "Bread flour", density_g_per_ml: 0.8877, price: 1 / 3 });
});

test("a typed cup weight becomes a density, and clearing it removes it", () => {
  const typed = (cupWeight: string) =>
    fromDraft({ ...toDraft(flour), cupWeight }, flour).input.density_g_per_ml;
  expect(typed("120")).toBe(0.5);
  expect(typed("")).toBeNull();
});

test("nonsense in a number box is reported on that box", () => {
  const { errors } = fromDraft({ ...toDraft(undefined), price: "four" }, undefined);
  expect(Object.keys(errors)).toEqual(["price"]);
});

test("filters by what is missing, what is unverified, and every word typed", () => {
  const egg = { ...flour, id: 2, name: "Egg", aliases: null, verified: true, price_per_base: null };
  const ids = (filter: Filter, search: string) =>
    filterIngredients([flour, egg], filter, search).map((i) => i.id);
  expect(ids("all", "")).toEqual([1, 2]);
  expect(ids("needs-data", "")).toEqual([2]);
  expect(ids("unverified", "")).toEqual([1]);
  expect(ids("all", "ap BAK")).toEqual([1]);
  expect(ids("all", "flour egg")).toEqual([]);
});

test("no price leaves out what the store does not sell", () => {
  const list = [
    flour,
    { ...flour, id: 2, price_per_base: null },
    { ...flour, id: 3, price_per_base: null, unavailable: true },
  ];
  expect(filterIngredients(list, "no-price", "").map((i) => i.id)).toEqual([2]);
});

test("sorting puts unknown values last and keeps names in order otherwise", () => {
  const list = [
    { ...flour, id: 1, name: "A", category: null, used_in: 2 },
    { ...flour, id: 2, name: "B", category: "Baking", used_in: 2 },
    { ...flour, id: 3, name: "C", category: "Alcohol", used_in: 5 },
  ];
  const names = (sort: Sort) => sortIngredients(list, sort).map((i) => i.name);
  expect(names("name")).toEqual(["A", "B", "C"]);
  expect(names("used")).toEqual(["C", "A", "B"]);
  expect(names("category")).toEqual(["C", "B", "A"]);
});
