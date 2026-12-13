import { useState } from "react";
import { ErrorText } from "@/components/ErrorText";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Select } from "@/components/ui/Field";
import { useIngredients, useMergeIngredient } from "@/lib/api/ingredients";
import type { Ingredient } from "@/lib/api/types/Ingredient";

/** For the same thing entered twice. Recipes move to the one that is kept. */
export function MergeInto({ ingredient, onDone }: { ingredient: Ingredient; onDone: () => void }) {
  const { data = [] } = useIngredients();
  const merge = useMergeIngredient();
  const [into, setInto] = useState(0);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-40 flex-1 lg:max-w-sm">
          <Select
            label="Same as another ingredient?"
            value={into}
            onChange={(e) => {
              setInto(Number(e.target.value));
            }}
          >
            <option value={0}>No</option>
            {data
              .filter((i) => i.id !== ingredient.id && i.name !== null)
              .map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
          </Select>
        </div>
        {into !== 0 && (
          <ConfirmButton
            confirm="Merge, cannot be undone"
            disabled={merge.isPending}
            onConfirm={() => {
              merge.mutate({ id: ingredient.id, into }, { onSuccess: onDone });
            }}
          >
            Merge into it
          </ConfirmButton>
        )}
      </div>
      <ErrorText error={merge.error} />
    </div>
  );
}
