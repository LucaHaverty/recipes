import { toSingular } from "./count";
import { parseAmount } from "./fraction";

type QtyMode = "exact" | "range" | "to_taste" | "pinch" | "unspecified";

export type ParsedLine = {
  mode: QtyMode;
  min: number | null;
  max: number | null;
  /** A known unit, a counted word such as "clove", or null for plain numbers. */
  unit: string | null;
  name: string;
  prep: string;
  optional: boolean;
};

/** How people write units, the unit it is stored as, and how many of it. */
const spellings: [words: string, unit: string, times?: number][] = [
  ["teaspoons teaspoon tsps tsp t", "tsp"],
  ["tablespoons tablespoon tbsps tbsp tbs tb T", "tbsp"],
  ["cups cup c", "cup"],
  ["fl-oz floz", "tbsp", 2],
  ["pints pint pt", "cup", 2],
  ["quarts quart qt", "cup", 4],
  ["gallons gallon gal", "cup", 16],
  ["milliliters millilitres milliliter millilitre ml mL", "ml"],
  ["liters litres liter litre l L", "l"],
  ["grams gram gr g", "g"],
  ["kilograms kilogram kilos kilo kg", "kg"],
  ["ounces ounce oz", "oz"],
  ["pounds pound lbs lb", "lb"],
];
const known = new Map(
  spellings.flatMap(([words, unit, times = 1]) =>
    words.split(" ").map((word) => [word, { unit, times }] as const),
  ),
);

const counted = new Set(
  (
    "clove can jar leaf slice sprig bunch stalk head stick piece package packet bag box bottle " +
    "fillet ear rib sheet strip cube wedge handful dash drop knob batch loaf scoop bulb"
  ).split(" "),
);

/** To offer while typing a unit. */
export const unitWords = [...new Set(spellings.map(([, unit]) => unit)), ...counted, "batch"];

/** Finds the stored unit for a written one. Null when it is not one we know. */
export function readUnit(written: string) {
  const word = written.replace(/\.$/, "");
  const found = known.get(word) ?? known.get(word.toLowerCase());
  if (found) return found;
  const one = toSingular(word.toLowerCase());
  return counted.has(one) || one === "batch" ? { unit: one, times: 1 } : null;
}

const number = String.raw`(?:\d+\s+\d+\s*\/\s*\d+|\d+\s*\/\s*\d+|\d*\.?\d+\s*[⅛¼⅓⅜½⅝⅔¾⅞]?|[⅛¼⅓⅜½⅝⅔¾⅞])`;
const quantity = new RegExp(String.raw`^(${number})(?:\s*(?:-|–|—|to|or)\s*(${number}))?\s*`, "i");

/** Reads "1-2 tbsp olive oil, divided". Whatever is not understood stays in the name. */
export function parseLine(text: string): ParsedLine {
  const line: ParsedLine = {
    mode: "unspecified",
    min: null,
    max: null,
    unit: null,
    name: "",
    prep: "",
    optional: false,
  };
  let rest = text
    .trim()
    .replace(/^[-•*▢☐]\s+/, "")
    .replace(/\s+/g, " ")
    .replace(/\bfl\.? ?oz\b\.?|\bfluid ounces?\b/i, "fl-oz");
  const prep: string[] = [];
  const take = (pattern: RegExp) => {
    const before = rest;
    rest = rest.replace(pattern, " ").replace(/\s+/g, " ").trim();
    return rest !== before.trim();
  };

  if (take(/[,(]?\s*\boptional\b\)?/i)) line.optional = true;
  if (take(/,?\s*\b(?:to|for) taste\b|^to taste\b/i)) line.mode = "to_taste";
  if (take(/^(?:a |1 )?(?:generous |big |small )?pinch(?:es)?(?: of)?\b/i)) line.mode = "pinch";

  const found = quantity.exec(rest);
  if (found && line.mode !== "pinch") {
    const min = parseAmount(found[1] ?? "");
    const max = parseAmount(found[2] ?? "");
    if (min != null) {
      line.min = min;
      line.max = max ?? null;
      line.mode = line.max === null ? "exact" : "range";
      rest = rest.slice(found[0].length);
      const word = /^([a-z-]+\.?)(?=\s|$|,|\()/i.exec(rest)?.[1];
      const unit = word ? readUnit(word) : null;
      // "2 cloves" is garlic's unit, but a bare "2 cans" still needs something to be a can of.
      if (word && unit) {
        line.unit = unit.unit;
        line.min *= unit.times;
        if (line.max !== null) line.max *= unit.times;
        rest = rest.slice(word.length).replace(/^\s*of\b/i, "");
      }
    }
  }

  rest = rest.replace(/\(([^)]*)\)/g, (_, inside: string) => {
    prep.push(inside.trim());
    return " ";
  });
  const comma = rest.search(/,| – | — /);
  if (comma >= 0) {
    prep.unshift(rest.slice(comma).replace(/^[\s,–—]+/, ""));
    rest = rest.slice(0, comma);
  }
  line.name = rest.replace(/\s+/g, " ").trim();
  line.prep = prep
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(", ");
  return line;
}
