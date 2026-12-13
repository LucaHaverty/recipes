import type { Ingredient } from "@/lib/api/types/Ingredient";
import type { PriceInput } from "@/lib/api/types/PriceInput";
import type { Unit } from "@/lib/api/types/Unit";
import { formatNumber, parseNumber } from "@/lib/number";

/** The price boxes' text, exactly as typed. */
export type PriceDraft = { price: string; amount: string; unit: Unit | ""; unavailable: boolean };
export type PriceErrors = { price?: string; amount?: string };

export const badNumber = "Use a number, such as 4.99";

export const numberText = (value: number | null | undefined) =>
  value == null ? "" : formatNumber(value, 4);

export const toPriceDraft = (from: Ingredient | undefined): PriceDraft => ({
  price: numberText(from?.price),
  amount: numberText(from?.price_per_amount),
  unit: from?.price_per_unit ?? "",
  unavailable: from?.unavailable ?? false,
});

/** Text the user did not touch keeps its exact stored value. Undefined means it is not a number. */
export const readNumber = (now: string, before: string, stored: number | null | undefined) =>
  now === before ? (stored ?? null) : parseNumber(now);

export function fromPriceDraft(
  draft: PriceDraft,
  original: Ingredient | undefined,
): { input: PriceInput; errors: PriceErrors } {
  const before = toPriceDraft(original);
  const price = readNumber(draft.price, before.price, original?.price);
  const amount = readNumber(draft.amount, before.amount, original?.price_per_amount);
  const errors: PriceErrors = {};
  if (price === undefined) errors.price = badNumber;
  if (amount === undefined) errors.amount = badNumber;
  return {
    input: {
      store_id: original?.store_id ?? null,
      price: price ?? null,
      price_per_amount: amount ?? null,
      price_per_unit: draft.unit || null,
      unavailable: draft.unavailable,
    },
    errors,
  };
}
