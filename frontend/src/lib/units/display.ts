import type { Unit } from "@/lib/api/types/Unit";
import type { UnitSystem } from "@/lib/api/types/UnitSystem";
import { fractionText, halves, kitchen, snap } from "./fraction";
import { countLabel } from "./count";
import { type Kind, type System, unitInfo, units } from "./units";

/** Canonical: g, ml or items. `max` is set for a range. */
export type Amount = { min: number; max: number | null; kind: Kind };

/** What is known about the ingredient (or recipe) being measured. */
export type Facts = {
  density: number | null;
  eachWeight: number | null;
  isLiquid: boolean;
  defaultUnit: Unit | null;
  defaultSystem: UnitSystem | null;
};

export type DisplayOptions = {
  /** `default` follows the line, then the ingredient, then `system`. The others override all that. */
  view: "default" | System;
  system: System;
  tolerance: number;
  cupsFromTbsp: number;
  digits: number;
};

/** Facts as the API names them. */
export const toFacts = (from: {
  density_g_per_ml: number | null;
  each_weight_g: number | null;
  is_liquid: boolean | null;
  default_unit: Unit | null;
  default_unit_system: UnitSystem | null;
}): Facts => ({
  density: from.density_g_per_ml,
  eachWeight: from.each_weight_g,
  isLiquid: from.is_liquid ?? false,
  defaultUnit: from.default_unit,
  defaultSystem: from.default_unit_system,
});

export type Shown = {
  display: string;
  exact?: string[];
  /** What to add so the amount can be shown in the unit that was asked for. */
  missing?: "density" | "eachWeight";
};

/** Multiplier from one kind to another, or the fact that is missing. */
function factor(from: Kind, to: Kind, facts: Facts): number | "density" | "eachWeight" {
  if (from === to) return 1;
  const grams: Record<Kind, number | null> = {
    weight: 1,
    volume: facts.density || null,
    count: facts.eachWeight || null,
  };
  const top = grams[from];
  const bottom = grams[to];
  if (top === null || bottom === null) {
    return (top === null ? from : to) === "volume" ? "density" : "eachWeight";
  }
  return top / bottom;
}

type Ends = number[];
type Text = { unit: string; base: number; parts: string[]; suffix?: string };

const trim = (value: number, decimals: number) => String(Number(value.toFixed(decimals)));

/** Both ends as fractions of one unit, or undefined when either is not close to one. */
function fractions(ends: Ends, unit: Unit, set: readonly number[], tolerance: number) {
  const { base } = units[unit];
  const snapped = ends.map((end) => snap(end / base, set, tolerance));
  if (!snapped.every((value) => value !== undefined)) return undefined;
  return { unit, base, parts: snapped.map(fractionText) };
}

const decimals = (ends: Ends, unit: Unit): Text => ({
  unit,
  base: units[unit].base,
  parts: ends.map((end) => trim(end / units[unit].base, 2)),
});

function metric(ends: Ends, small: "g" | "ml"): Text {
  const largest = Math.max(...ends);
  if (Math.round(largest) >= 1000) return decimals(ends, small === "g" ? "kg" : "l");
  const round = (value: number) =>
    value >= 10 ? String(Math.round(value)) : trim(value, value < 0.1 ? 2 : 1);
  return { unit: small, base: 1, parts: ends.map(round) };
}

function imperialVolume(ends: Ends, { tolerance, cupsFromTbsp }: DisplayOptions): Text {
  // The smaller end picks the unit: 2-4 tbsp, not ⅛-¼ cup. A hair under a boundary reaches it.
  const smallest = Math.min(...ends) * 1.005;
  const start = smallest >= cupsFromTbsp * 15 ? 0 : smallest >= 15 ? 1 : 2;
  const ladder = (["cup", "tbsp", "tsp"] as const).slice(start);
  for (const unit of ladder) {
    // Nobody measures out 17 tablespoons, so a decimal of the bigger unit is better by then.
    if (Math.max(...ends) > 16 * units[unit].base && unit !== ladder[0]) break;
    const text = fractions(ends, unit, unit === "tbsp" ? halves : kitchen, tolerance);
    if (text) return text;
  }
  return decimals(ends, ladder[0] ?? "tsp");
}

function imperialWeight(ends: Ends, { tolerance }: DisplayOptions): Text {
  const pound = units.lb.base;
  const ounces = ends.map((end) => end / units.oz.base);
  const [only] = ounces;
  if (Math.max(...ounces) * 1.01 < 16) {
    return fractions(ends, "oz", kitchen, tolerance) ?? decimals(ends, "oz");
  }
  if (ends.length > 1 || only === undefined) {
    return fractions(ends, "lb", kitchen, tolerance) ?? decimals(ends, "oz");
  }
  const rounded = Math.round(only * 2) / 2;
  const rest = rounded % 16;
  return {
    unit: "lb",
    base: pound,
    parts: [String(Math.floor(rounded / 16))],
    ...(rest > 0 && { suffix: ` ${fractionText(rest)} oz` }),
  };
}

/** One fixed unit, chosen by the line or the ingredient. */
function inUnit(ends: Ends, unit: Unit, { tolerance }: DisplayOptions): Text {
  if (unit === "g" || unit === "ml") {
    const text = metric(
      ends.map((end) => Math.min(end, 999)),
      unit,
    );
    return Math.max(...ends) < 999 ? text : decimals(ends, unit);
  }
  if (unit === "kg" || unit === "l") return decimals(ends, unit);
  return fractions(ends, unit, kitchen, tolerance) ?? decimals(ends, unit);
}

function inSystem(ends: Ends, kind: Kind, system: System, options: DisplayOptions): Text {
  if (system === "metric") return metric(ends, kind === "weight" ? "g" : "ml");
  return kind === "weight" ? imperialWeight(ends, options) : imperialVolume(ends, options);
}

/** What "1½" is worth as a number. */
function worth(text: string) {
  for (const value of kitchen) {
    const glyph = fractionText(value);
    if (text.endsWith(glyph)) return Number(text.slice(0, -glyph.length) || 0) + value;
  }
  return Number(text);
}

const significant = (value: number, digits: number) => String(Number(value.toPrecision(digits)));

export function showAmount(
  amount: Amount,
  line: { enteredUnit: string | null; override: Unit | null },
  facts: Facts,
  options: DisplayOptions,
  scale = 1,
): Shown {
  const { view, digits } = options;
  const fixed = view === "default" ? (line.override ?? facts.defaultUnit) : null;
  const ownSystem = facts.defaultSystem === "auto" ? null : facts.defaultSystem;
  const system = view === "default" ? (ownSystem ?? options.system) : view;

  let kind = amount.kind;
  let missing: Shown["missing"];
  if (fixed) kind = units[fixed].kind;
  else if (system === "metric" && kind === "volume" && facts.density && !facts.isLiquid) {
    kind = "weight";
  }
  let convert = factor(amount.kind, kind, facts);
  if (typeof convert === "string") {
    missing = convert;
    kind = amount.kind;
    convert = 1;
  }
  const by = convert * scale;
  const ends = [amount.min * by];
  if (amount.max !== null && amount.max !== amount.min) ends.push(amount.max * by);

  const counted = kind === "count";
  let text: Text;
  if (missing) {
    // Never guess: stay in the unit it was entered in.
    const entered = line.enteredUnit;
    text =
      entered !== null && entered in units && !counted
        ? inUnit(ends, entered as Unit, options)
        : { ...inUnit(ends, "each", options), unit: entered ?? "each" };
  } else if (counted) {
    text = {
      ...inUnit(ends, "each", options),
      unit: amount.kind === "count" ? (line.enteredUnit ?? "each") : "each",
    };
  } else {
    text = fixed ? inUnit(ends, fixed, options) : inSystem(ends, kind, system, options);
  }

  const largest = Math.max(...text.parts.map(worth));
  const label = (unit: string, size: number) => {
    const wordy = unit === "cup" || unitInfo(unit).kind === "count";
    return wordy ? countLabel(unit, size) : ` ${unit}`;
  };
  const display = `${text.parts.join("–")}${label(text.unit, largest)}${text.suffix ?? ""}`;

  const list = (values: number[], base: number, unit: string) => {
    const shown = values.map((value) => significant(value / base, digits));
    return `${shown.join("–")}${label(unit, Math.max(...values) / base)}`;
  };
  const inDisplayUnit = list(ends, text.base, text.unit);
  const original = unitInfo(line.enteredUnit);
  const entered = list(
    amount.max === null || amount.max === amount.min ? [amount.min] : [amount.min, amount.max],
    original.base,
    line.enteredUnit ?? "each",
  );
  const suffixWorth = text.suffix ? worth(text.suffix.trim().split(" ")[0] ?? "") / 16 : 0;
  const rounded = ends.some((end, i) => {
    const shown = worth(text.parts[i] ?? "0") + suffixWorth;
    return Math.abs(shown - end / text.base) > 1e-6 * Math.max(1, shown);
  });
  const converted = text.unit !== (line.enteredUnit ?? "each");
  if (!rounded && !converted) return missing ? { display, missing } : { display };

  const baseUnit = { weight: "g", volume: "ml", count: "each" }[kind];
  const exact = [inDisplayUnit];
  const canonical = list(ends, 1, baseUnit);
  if (kind !== "count" && canonical !== inDisplayUnit) exact.push(canonical);
  exact.push(
    scale === 1 ? `Entered as ${entered}` : `Entered as ${entered}, scaled ×${trim(scale, 3)}`,
  );
  return { display, exact, ...(missing && { missing }) };
}
