import type { Ingredient } from "@/lib/api/types/Ingredient";
import type { IngredientInput } from "@/lib/api/types/IngredientInput";
import type { Unit } from "@/lib/api/types/Unit";
import type { UnitSystem } from "@/lib/api/types/UnitSystem";
import { formatNumber } from "@/lib/number";
import { units } from "@/lib/units/units";
import {
  badNumber,
  fromPriceDraft,
  numberText,
  type PriceDraft,
  readNumber,
  toPriceDraft,
} from "./priceDraft";

/** The form's text, exactly as typed. Density is edited as the weight of a cup. */
export type Draft = PriceDraft & {
  name: string;
  aliases: string;
  category: string;
  notes: string;
  cupWeight: string;
  eachWeight: string;
  liquid: boolean;
  staple: boolean;
  system: UnitSystem;
  defaultUnit: Unit | "";
};
export type DraftErrors = Partial<Record<keyof Draft, string>>;

export const cupWeight = (density: number) => density * units.cup.base;

export function toDraft(from: Ingredient | undefined): Draft {
  const density = from?.density_g_per_ml;
  return {
    ...toPriceDraft(from),
    name: from?.name ?? "",
    aliases: from?.aliases?.join(", ") ?? "",
    category: from?.category ?? "",
    notes: from?.notes ?? "",
    cupWeight: density == null ? "" : formatNumber(cupWeight(density), 1),
    eachWeight: numberText(from?.each_weight_g),
    liquid: from?.is_liquid ?? false,
    staple: from?.staple ?? false,
    system: from?.default_unit_system ?? "auto",
    defaultUnit: from?.default_unit ?? "",
  };
}

export function fromDraft(
  draft: Draft,
  original: Ingredient | undefined,
): { input: IngredientInput; errors: DraftErrors } {
  const before = toDraft(original);
  const price = fromPriceDraft(draft, original);
  const errors: DraftErrors = { ...price.errors };
  const each = readNumber(draft.eachWeight, before.eachWeight, original?.each_weight_g);
  if (each === undefined) errors.eachWeight = badNumber;
  let density = original?.density_g_per_ml ?? null;
  if (draft.cupWeight !== before.cupWeight) {
    const cup = readNumber(draft.cupWeight, before.cupWeight, null);
    if (cup === undefined) errors.cupWeight = badNumber;
    density = cup == null ? null : cup / units.cup.base;
  }
  const input: IngredientInput = {
    ...price.input,
    name: draft.name,
    aliases: draft.aliases.split(","),
    category: draft.category,
    notes: draft.notes,
    density_g_per_ml: density,
    each_weight_g: each ?? null,
    is_liquid: draft.liquid,
    staple: draft.staple,
    default_unit_system: draft.system,
    default_unit: draft.defaultUnit || null,
  };
  return { input, errors };
}
