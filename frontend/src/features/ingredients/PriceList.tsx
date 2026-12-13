import { useState } from "react";
import { ErrorText } from "@/components/ErrorText";
import { useSetPrice } from "@/lib/api/ingredients";
import type { Ingredient } from "@/lib/api/types/Ingredient";
import { PriceFields } from "./PriceFields";
import { fromPriceDraft, type PriceErrors, toPriceDraft } from "./priceDraft";

/** One ingredient's price, saved as soon as focus leaves the row. */
function PriceRow({ ingredient }: { ingredient: Ingredient }) {
  const [draft, setDraft] = useState(() => toPriceDraft(ingredient));
  const [saved, setSaved] = useState(draft);
  const [errors, setErrors] = useState<PriceErrors>({});
  const save = useSetPrice();

  const commit = (next: typeof draft) => {
    if (JSON.stringify(next) === JSON.stringify(saved)) return;
    const { input, errors: found } = fromPriceDraft(next, ingredient);
    setErrors(found);
    if (found.price ?? found.amount) return;
    save.mutate(
      { id: ingredient.id, price: input },
      {
        onSuccess: () => {
          setSaved(next);
        },
      },
    );
  };
  const same = JSON.stringify(draft) === JSON.stringify(saved);
  const status = save.isPending ? "Saving…" : same && save.isSuccess ? "Saved" : "";

  return (
    <li
      className="grid gap-x-6 gap-y-2 border-t border-line px-4 py-3 first:border-t-0 lg:grid-cols-[1fr_2fr]"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) commit(draft);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit(draft);
      }}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-medium">{ingredient.name ?? "Unnamed ingredient"}</h3>
        <span role="status" className="text-sm text-muted">
          {status}
        </span>
      </div>
      <div>
        <PriceFields
          hideLabels
          value={draft}
          errors={errors}
          onChange={(next) => {
            setDraft(next);
            // A tick is a finished choice, unlike half-typed text.
            if (next.unavailable !== draft.unavailable) commit(next);
          }}
        />
        <ErrorText error={save.error} />
      </div>
    </li>
  );
}

/** Fill in prices for many ingredients in a row. Switching store starts each row afresh. */
export function PriceList({ ingredients }: { ingredients: readonly Ingredient[] }) {
  return (
    <ul>
      {ingredients.map((ingredient) => (
        <PriceRow key={`${ingredient.id}-${ingredient.store_id ?? 0}`} ingredient={ingredient} />
      ))}
    </ul>
  );
}
