import type { CostRange } from "./api/types/CostRange";
import type { Line } from "./api/types/Line";
import type { RecipeCost } from "./api/types/RecipeCost";
import type { Settings } from "./api/types/Settings";
import { formatExactMoney, formatMoney } from "./number";
import { type DisplayOptions, showAmount, type Shown, toFacts } from "./units/display";
import { unitInfo } from "./units/units";

export const recipeTitle = (recipe: { title: string | null }) => recipe.title ?? "Untitled recipe";

export const lineName = (line: Pick<Line, "name" | "free_text" | "ingredient_id">) =>
  line.name ?? line.free_text ?? (line.ingredient_id === null ? "" : "Unnamed ingredient");

/** What follows the name: "torn (optional)". Undefined when there is nothing to say. */
export const linePrep = (line: Pick<Line, "prep_note" | "optional">) =>
  [line.prep_note, line.optional && "(optional)"].filter(Boolean).join(" ") || undefined;

export const unitViews = [
  { value: "default", label: "Default" },
  { value: "imperial", label: "Imperial" },
  { value: "metric", label: "Metric" },
] as const;
export type UnitView = (typeof unitViews)[number]["value"];

export const displayOptions = (
  settings: Settings | undefined,
  view: UnitView = "default",
): DisplayOptions => ({
  view,
  system: settings?.unit_system === "metric" ? "metric" : "imperial",
  tolerance: settings?.rounding_tolerance ?? 0.05,
  cupsFromTbsp: settings?.cups_from_tbsp ?? 4,
  digits: settings?.exact_digits ?? 5,
});

/** A line's amount, ready to read. Undefined when it has none. */
export function showLine(line: Line, options: DisplayOptions, scale = 1): Shown | undefined {
  if (line.qty_mode === "to_taste") return { display: "To taste" };
  if (line.qty_mode === "pinch") return { display: "Pinch" };
  const min = line.qty_min ?? line.qty_max;
  if (min === null) return undefined;
  return showAmount(
    { min, max: line.qty_max, kind: unitInfo(line.entered_unit).kind },
    { enteredUnit: line.entered_unit, override: line.display_override },
    toFacts(line),
    options,
    scale,
  );
}

/** "$4.20", or "$4.20–$5.10" for a range unless the setting asks for the middle. */
export function costText(cost: CostRange, settings: Settings | undefined, scale = 1) {
  const low = formatMoney(cost.low * scale);
  const high = formatMoney(cost.high * scale);
  if (low === high) return low;
  if (settings?.range_cost === "midpoint") return formatMoney(((cost.low + cost.high) / 2) * scale);
  return `${low}–${high}`;
}

/** The same, with the unrounded cost when that says more. */
export function showCost(cost: CostRange, settings: Settings | undefined, scale = 1) {
  const display = costText(cost, settings, scale);
  const ends = [cost.low, cost.high].map((end) =>
    formatExactMoney(end * scale, settings?.exact_digits ?? 5),
  );
  const exact = [...new Set(ends)].join("–");
  return exact === display ? { display } : { display, exact: [exact] };
}

/** Nothing in it has a price yet, so there is no cost worth showing. */
export const hasCost = (cost: RecipeCost) => cost.total.high > 0 || !cost.incomplete;

/** 95 is "1 h 35 min". */
export function minutesText(minutes: number) {
  const whole = Math.round(minutes);
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  if (hours === 0) return `${whole} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** Consecutive lines with the same label, in order. */
export function groupLines<T extends { group_label: string | null }>(lines: readonly T[]) {
  const groups: { label: string | null; lines: T[] }[] = [];
  for (const line of lines) {
    const last = groups.at(-1);
    if (last && last.label === line.group_label) last.lines.push(line);
    else groups.push({ label: line.group_label, lines: [line] });
  }
  return groups;
}
