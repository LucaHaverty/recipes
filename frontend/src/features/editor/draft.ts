import type { Image } from "@/lib/api/types/Image";
import type { ImportedRecipe } from "@/lib/api/types/ImportedRecipe";
import type { LineInput } from "@/lib/api/types/LineInput";
import type { RecipeDetail } from "@/lib/api/types/RecipeDetail";
import type { RecipeInput } from "@/lib/api/types/RecipeInput";
import type { Unit } from "@/lib/api/types/Unit";
import { lineName } from "@/lib/recipe";
import { toSingular } from "@/lib/units/count";
import { editText, parseAmount } from "@/lib/units/fraction";
import { parseLine, readUnit } from "@/lib/units/parse";
import { unitInfo, units } from "@/lib/units/units";
import type { Target } from "@/lib/match";

/** One ingredient line, exactly as typed. Parsed on save, so nothing typed is ever rejected. */
export type LineDraft = {
  kind: "line";
  key: number;
  min: string;
  max: string;
  unit: string;
  name: string;
  prep: string;
  optional: boolean;
  /** Set when picked from the list. Otherwise the name decides. */
  target: Target | null;
  /** Keep the name as plain text instead of linking or creating an ingredient. */
  plain: boolean;
  override: Unit | "";
};
/** A heading such as "For the sauce". Lines below it belong to it. */
export type GroupDraft = { kind: "group"; key: number; label: string };
type RowDraft = LineDraft | GroupDraft;
export type StepDraft = { key: number; text: string; timer: string; passive: boolean };

export type Draft = {
  title: string;
  description: string;
  notes: string;
  source: string;
  servings: string;
  servingsUnit: string;
  yieldAmount: string;
  yieldUnit: string;
  /** The same batch measured the other way: cups for a weight, grams for a volume. */
  yieldOther: string;
  active: string;
  passive: string;
  tags: string[];
  images: Image[];
  rows: RowDraft[];
  steps: StepDraft[];
  nextKey: number;
};

export const emptyDraft: Draft = {
  title: "",
  description: "",
  notes: "",
  source: "",
  servings: "",
  servingsUnit: "",
  yieldAmount: "",
  yieldUnit: "",
  yieldOther: "",
  active: "",
  passive: "",
  tags: [],
  images: [],
  rows: [],
  steps: [],
  nextKey: 1,
};

const text = (value: number | null) => (value === null ? "" : editText(value));

/** The amount of the other kind that one batch has, or null when the yield is not enough to say. */
const otherYield = (kind: string | null, yields: number, density: number) =>
  kind === "weight"
    ? yields / density / units.cup.base
    : kind === "volume"
      ? yields * density
      : null;

export function toDraft(recipe: RecipeDetail): Draft {
  let key = 1;
  const rows: RowDraft[] = [];
  let group: string | null = null;
  for (const line of recipe.lines) {
    if (line.group_label !== group) {
      group = line.group_label;
      rows.push({ kind: "group", key: key++, label: group ?? "" });
    }
    const { base } = unitInfo(line.entered_unit);
    const special = line.qty_mode === "to_taste" ? "to taste" : "pinch";
    const worded = line.qty_mode === "to_taste" || line.qty_mode === "pinch";
    rows.push({
      kind: "line",
      key: key++,
      min: worded ? special : text(line.qty_min === null ? null : line.qty_min / base),
      max: worded ? "" : text(line.qty_max === null ? null : line.qty_max / base),
      unit: line.entered_unit ?? "",
      name: lineName(line),
      prep: line.prep_note ?? "",
      optional: line.optional ?? false,
      target:
        line.ingredient_id !== null
          ? { kind: "ingredient", id: line.ingredient_id }
          : line.sub_recipe_id !== null
            ? { kind: "recipe", id: line.sub_recipe_id }
            : null,
      plain: line.free_text !== null,
      override: line.display_override ?? "",
    });
  }
  const { yield_qty: yields, yield_kind: kind, density_g_per_ml: density } = recipe;
  const { base } = unitInfo(recipe.yield_unit);
  return {
    title: recipe.title ?? "",
    description: recipe.description ?? "",
    notes: recipe.notes ?? "",
    source: recipe.source ?? "",
    servings: text(recipe.servings),
    servingsUnit: recipe.servings_unit ?? "",
    yieldAmount: text(yields === null ? null : yields / base),
    yieldUnit: recipe.yield_unit ?? "",
    yieldOther: text(yields && density ? otherYield(kind, yields, density) : null),
    active: text(recipe.active_minutes),
    passive: text(recipe.passive_minutes),
    tags: recipe.tags,
    images: recipe.images,
    rows,
    steps: recipe.steps.map((step) => ({
      key: key++,
      text: step.text ?? "",
      timer: text(step.timer_minutes),
      passive: step.is_passive ?? false,
    })),
    nextKey: key,
  };
}

/** A copy to change and save as a new recipe. Photos stay with the original. */
export const toCopy = (recipe: RecipeDetail): Draft => ({
  ...toDraft(recipe),
  title: recipe.title === null ? "" : `${recipe.title} (copy)`,
  images: [],
});

/** What another site says, to be checked by the user. */
export function fromImport(recipe: ImportedRecipe, address: string): Draft {
  const draft: Draft = {
    ...emptyDraft,
    title: recipe.title ?? "",
    description: recipe.description ?? "",
    source: address,
    servings: text(recipe.servings),
    servingsUnit: recipe.servings_unit ?? "",
    active: text(recipe.active_minutes),
    passive: text(recipe.passive_minutes),
    tags: recipe.tags,
    images: recipe.image ? [recipe.image] : [],
  };
  return addSteps(addLines(draft, recipe.lines.join("\n")), recipe.steps.join("\n"));
}

/** Adds a row per line of pasted text. "For the sauce:" starts a group. */
export function addLines(draft: Draft, pasted: string): Draft {
  let key = draft.nextKey;
  const rows = splitLines(pasted).map((line): RowDraft => {
    if (line.endsWith(":")) return { kind: "group", key: key++, label: line.slice(0, -1) };
    const parsed = parseLine(line);
    const words = { to_taste: "to taste", pinch: "pinch" };
    const worded = parsed.mode === "to_taste" || parsed.mode === "pinch";
    return {
      kind: "line",
      key: key++,
      min: worded ? words[parsed.mode as keyof typeof words] : text(parsed.min),
      max: worded ? "" : text(parsed.max),
      unit: parsed.unit ?? "",
      name: parsed.name,
      prep: parsed.prep,
      optional: parsed.optional,
      target: null,
      plain: false,
      override: "",
    };
  });
  return { ...draft, rows: [...draft.rows, ...rows], nextKey: key };
}

/** Adds a step per line of pasted text, without any numbering it came with. */
export function addSteps(draft: Draft, pasted: string): Draft {
  let key = draft.nextKey;
  const steps = splitLines(pasted)
    .map((line) => line.replace(/^(?:step\s*)?\d+[.):]\s*/i, ""))
    .filter((line) => line && !/^step \d+$/i.test(line))
    .map((line) => ({ key: key++, text: line, timer: findMinutes(line), passive: false }));
  return { ...draft, steps: [...draft.steps, ...steps], nextKey: key };
}

const splitLines = (pasted: string) =>
  pasted
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

/** The first time mentioned, for a timer. Of "8 to 10 minutes", the shorter. */
export function findMinutes(step: string) {
  const found =
    /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*\d+(?:\.\d+)?)?[\s-]*(hours?|hrs?|h|minutes?|mins?|min)\b/i.exec(
      step,
    );
  if (!found) return "";
  const hours = /^h/i.test(found[2] ?? "");
  return text(Number(found[1]) * (hours ? 60 : 1));
}

const isPinch = (typed: string) => /^(a )?pinch$/i.test(typed.trim());
const isToTaste = (typed: string) => /^(to )?taste$/i.test(typed.trim());

/** Boxes that hold something other than an amount, by row key or field name. */
export function findErrors(draft: Draft) {
  const errors = new Map<string, string>();
  const check = (key: string, typed: string) => {
    if (parseAmount(typed) === undefined) errors.set(key, "Use a number, such as 1.5 or 1 1/2");
  };
  for (const key of ["servings", "yieldAmount", "yieldOther", "active", "passive"] as const) {
    check(key, draft[key]);
  }
  for (const row of draft.rows) {
    if (row.kind === "group") continue;
    if (!isPinch(row.min) && !isToTaste(row.min)) check(`min-${row.key}`, row.min);
    check(`max-${row.key}`, row.max);
  }
  for (const step of draft.steps) check(`timer-${step.key}`, step.timer);
  return errors;
}

function lineInput(
  row: LineDraft,
  group: string,
  find: (name: string) => Target | undefined,
): LineInput {
  const typed = row.unit.trim();
  // "pint" and "fl oz" are stored as cups and tablespoons.
  const unit = typed === "" ? null : (readUnit(typed) ?? { unit: toSingular(typed), times: 1 });
  const amount = (value: string) => {
    const parsed = parseAmount(value);
    return parsed == null ? null : parsed * (unit?.times ?? 1);
  };
  const min = amount(row.min);
  const max = amount(row.max);
  const mode = isPinch(row.min)
    ? "pinch"
    : isToTaste(row.min)
      ? "to_taste"
      : min === null && max === null
        ? "unspecified"
        : max === null
          ? "exact"
          : "range";
  const target = row.plain ? undefined : (row.target ?? find(row.name));
  return {
    ingredient_id: target?.kind === "ingredient" ? target.id : null,
    sub_recipe_id: target?.kind === "recipe" ? target.id : null,
    name: row.name,
    link: !row.plain,
    group_label: group,
    prep_note: row.prep,
    optional: row.optional,
    qty_mode: mode,
    qty_min: min,
    qty_max: max,
    entered_unit: unit?.unit ?? null,
    display_override: row.override || null,
  };
}

/** `find` links names that were typed rather than picked. Boxes with errors count as empty. */
export function toInput(draft: Draft, find: (name: string) => Target | undefined): RecipeInput {
  const number = (typed: string) => parseAmount(typed) ?? null;
  const minutes = (typed: string) => {
    const value = number(typed);
    return value === null ? null : Math.round(value);
  };
  const lines: LineInput[] = [];
  let group = "";
  for (const row of draft.rows) {
    if (row.kind === "group") group = row.label;
    else if (row.name.trim() || row.min.trim() || row.prep.trim()) {
      lines.push(lineInput(row, group, find));
    }
  }

  const yieldUnit = draft.yieldUnit.trim();
  const known = readUnit(yieldUnit);
  const yieldAmount = number(draft.yieldAmount);
  const unit = known?.unit ?? (toSingular(yieldUnit) || null);
  const amount = yieldAmount === null ? null : yieldAmount * (known?.times ?? 1);
  const other = number(draft.yieldOther);
  const { kind, base } = unitInfo(unit);
  let density = null;
  if (amount && other && kind === "weight") density = (amount * base) / (other * units.cup.base);
  if (amount && other && kind === "volume") density = other / (amount * base);

  return {
    title: draft.title,
    description: draft.description,
    notes: draft.notes,
    source: draft.source,
    servings: number(draft.servings),
    servings_unit: draft.servingsUnit,
    yield_amount: amount,
    yield_unit: unit,
    density_g_per_ml: density,
    active_minutes: minutes(draft.active),
    passive_minutes: minutes(draft.passive),
    tags: draft.tags,
    images: draft.images.map(({ id, caption }) => ({ id, caption })),
    lines,
    steps: draft.steps
      .filter((step) => step.text.trim())
      .map((step) => ({
        text: step.text,
        timer_minutes: number(step.timer),
        is_passive: step.passive,
      })),
  };
}
