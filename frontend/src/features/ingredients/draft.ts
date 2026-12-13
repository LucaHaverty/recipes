import type { Ingredient } from "@/lib/api/types/Ingredient";
import type { IngredientInput } from "@/lib/api/types/IngredientInput";
import type { Unit } from "@/lib/api/types/Unit";
import type { UnitSystem } from "@/lib/api/types/UnitSystem";
import { formatNumber, parseNumber } from "@/lib/number";
import { units } from "@/lib/units/units";

/** The form's text, exactly as typed. Density is edited as the weight of a cup. */
export type Draft = {
  name: string;
  aliases: string;
  category: string;
  notes: string;
  price: string;
  amount: string;
  unit: Unit | "";
  cupWeight: string;
  eachWeight: string;
  system: UnitSystem;
  defaultUnit: Unit | "";
};
export type DraftErrors = Partial<Record<keyof Draft, string>>;

const numberText = (value: number | null | undefined) =>
  value == null ? "" : formatNumber(value, 4);

export const cupWeight = (density: number) => density * units.cup.base;

export function toDraft(from: Ingredient | undefined): Draft {
  const density = from?.density_g_per_ml;
  return {
    name: from?.name ?? "",
    aliases: from?.aliases?.join(", ") ?? "",
    category: from?.category ?? "",
    notes: from?.notes ?? "",
    price: numberText(from?.price),
    amount: numberText(from?.price_per_amount),
    unit: from?.price_per_unit ?? "",
    cupWeight: density == null ? "" : formatNumber(cupWeight(density), 1),
    eachWeight: numberText(from?.each_weight_g),
    system: from?.default_unit_system ?? "auto",
    defaultUnit: from?.default_unit ?? "",
  };
}

/** Reads the form. Numbers the user did not touch keep their exact stored value. */
export function fromDraft(
  draft: Draft,
  original: Ingredient | undefined,
): { input: IngredientInput; errors: DraftErrors } {
  const before = toDraft(original);
  const errors: DraftErrors = {};
  const number = (field: keyof Draft, stored: number | null | undefined, scale = 1) => {
    if (draft[field] === before[field]) return stored ?? null;
    const value = parseNumber(draft[field]);
    if (value === undefined) errors[field] = "Use a number, such as 4.99";
    return value == null ? null : value / scale;
  };
  const input: IngredientInput = {
    name: draft.name,
    aliases: draft.aliases.split(","),
    category: draft.category,
    notes: draft.notes,
    price: number("price", original?.price),
    price_per_amount: number("amount", original?.price_per_amount),
    price_per_unit: draft.unit || null,
    density_g_per_ml: number("cupWeight", original?.density_g_per_ml, units.cup.base),
    each_weight_g: number("eachWeight", original?.each_weight_g),
    default_unit_system: draft.system,
    default_unit: draft.defaultUnit || null,
  };
  return { input, errors };
}
