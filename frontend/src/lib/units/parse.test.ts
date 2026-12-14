import { describe, expect, test } from "vitest";
import { editText, parseAmount } from "./fraction";
import { type ParsedLine, parseLine } from "./parse";

const line = (over: Partial<ParsedLine>): ParsedLine => ({
  mode: "exact",
  min: null,
  max: null,
  unit: null,
  name: "",
  prep: "",
  optional: false,
  ...over,
});

test.each<[string, Partial<ParsedLine>]>([
  [
    "1-2 tbsp olive oil, divided",
    { mode: "range", min: 1, max: 2, unit: "tbsp", name: "olive oil", prep: "divided" },
  ],
  ["1 1/2 cups all-purpose flour", { min: 1.5, unit: "cup", name: "all-purpose flour" }],
  ["1½ c. flour", { min: 1.5, unit: "cup", name: "flour" }],
  ["½ tsp salt", { min: 0.5, unit: "tsp", name: "salt" }],
  ["500g bread flour", { min: 500, unit: "g", name: "bread flour" }],
  [
    "2 to 3 cloves garlic, minced",
    { mode: "range", min: 2, max: 3, unit: "clove", name: "garlic", prep: "minced" },
  ],
  ["1 can (14 oz) diced tomatoes", { min: 1, unit: "can", name: "diced tomatoes", prep: "14 oz" }],
  ["3 large eggs", { min: 3, name: "large eggs" }],
  ["4 fl oz cream", { min: 8, unit: "tbsp", name: "cream" }],
  ["1 T butter", { min: 1, unit: "tbsp", name: "butter" }],
  ["1 t butter", { min: 1, unit: "tsp", name: "butter" }],
  ["2 cups of milk", { min: 2, unit: "cup", name: "milk" }],
  ["salt, to taste", { mode: "to_taste", name: "salt" }],
  ["pinch of saffron", { mode: "pinch", name: "saffron" }],
  ["A pinch of salt", { mode: "pinch", name: "salt" }],
  ["parsley (optional)", { mode: "unspecified", name: "parsley", optional: true }],
  [
    "1 tbsp chives, chopped, optional",
    { min: 1, unit: "tbsp", name: "chives", prep: "chopped", optional: true },
  ],
  ["olive oil", { mode: "unspecified", name: "olive oil" }],
  ["• 2 onions", { min: 2, name: "onions" }],
  ["2 limes", { min: 2, name: "limes" }],
  ["1/4 cup/60 ml water", { min: 0.25, unit: "cup", name: "water" }],
  ["250g / 9 oz / 2 cups flour, sifted", { min: 250, unit: "g", name: "flour", prep: "sifted" }],
  [
    "0.33333334326744 cup finely diced onion",
    { min: 1 / 3, unit: "cup", name: "finely diced onion" },
  ],
  ["0.67 cup rice", { min: 2 / 3, unit: "cup", name: "rice" }],
  ["1.33-1.5 cups stock", { mode: "range", min: 1 + 1 / 3, max: 1.5, unit: "cup", name: "stock" }],
  ["0.13 tsp cayenne", { min: 1 / 8, unit: "tsp", name: "cayenne" }],
  ["0.33 kg potatoes", { min: 0.33, unit: "kg", name: "potatoes" }],
  ["1.2 lb beef", { min: 1.2, unit: "lb", name: "beef" }],
  ["1 quart (1L) low-sodium stock", { min: 4, unit: "cup", name: "low-sodium stock" }],
  ["1/4 cup (about 25g) minced sage", { min: 0.25, unit: "cup", name: "minced sage" }],
  [
    "1 to 1 1/2 ounces gelatin (4 to 6 packets; 30 to 45g)",
    {
      mode: "range",
      min: 1,
      max: 1.5,
      unit: "oz",
      name: "gelatin",
      prep: "4 to 6 packets; 30 to 45g",
    },
  ],
  ["1 pound (450g) beef (20% fat)", { min: 1, unit: "lb", name: "beef", prep: "20% fat" }],
  [
    "1 (28-ounce; 800g) can tomatoes",
    { min: 1, unit: "can", name: "tomatoes", prep: "28-ounce; 800g" },
  ],
  [
    "4 medium cloves garlic, minced",
    { min: 4, unit: "clove", name: "garlic", prep: "minced, medium" },
  ],
  ["4 oz. lo mein noodles ($1.30)", { min: 4, unit: "oz", name: "lo mein noodles" }],
  [
    "1 handful cilantro (optional, $0.10)",
    { min: 1, unit: "handful", name: "cilantro", optional: true },
  ],
  ["", { mode: "unspecified" }],
])("%j", (text, expected) => {
  expect(parseLine(text)).toEqual(line(expected));
});

describe("amount boxes", () => {
  test.each([
    ["1", 1],
    ["1.5", 1.5],
    ["1/3", 1 / 3],
    ["1 1/2", 1.5],
    ["1½", 1.5],
    ["⅔", 2 / 3],
    ["", null],
    ["1/0", undefined],
    ["one", undefined],
    ["-1", undefined],
  ])("%j is %j", (text, expected) => {
    expect(parseAmount(text)).toBe(expected);
  });
  test.each([1 / 3, 1.5, 2, 0.87423, 12, 2.875])("%j survives being edited", (value) => {
    expect(parseAmount(editText(value))).toBeCloseTo(value, 9);
  });
});
