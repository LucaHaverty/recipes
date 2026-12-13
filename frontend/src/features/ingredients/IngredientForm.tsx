import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Select, TextArea } from "@/components/ui/Field";
import { useDeleteIngredient, useSaveIngredient } from "@/lib/api/ingredients";
import type { Ingredient } from "@/lib/api/types/Ingredient";
import { unitNames } from "@/lib/units/units";
import { type Draft, type DraftErrors, fromDraft, toDraft } from "./draft";

type Props = {
  /** Leave out to add a new one. */
  ingredient?: Ingredient;
  categories: readonly string[];
  onClose: () => void;
};

export function IngredientForm({ ingredient, categories, onClose }: Props) {
  const [draft, setDraft] = useState(() => toDraft(ingredient));
  const [errors, setErrors] = useState<DraftErrors>({});
  const [confirming, setConfirming] = useState(false);
  const save = useSaveIngredient();
  const remove = useDeleteIngredient();
  const busy = save.isPending || remove.isPending;
  const failure = save.error ?? remove.error;

  const submit = (verify: boolean) => {
    const { input, errors: found } = fromDraft(draft, ingredient);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    save.mutate({ id: ingredient?.id, input, verify }, { onSuccess: onClose });
  };
  const bind = (field: keyof Draft) => ({
    value: draft[field],
    error: errors[field],
    onChange: (e: { target: { value: string } }) => {
      setDraft({ ...draft, [field]: e.target.value });
    },
  });
  const unitOptions = unitNames.map((unit) => <option key={unit}>{unit}</option>);

  return (
    <form
      noValidate
      aria-label={ingredient ? `Edit ${ingredient.name ?? "unnamed ingredient"}` : "New ingredient"}
      className="flex flex-col gap-4 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Field label="Name" autoFocus={!ingredient} {...bind("name")} />
        <Field label="Category" list="ingredient-categories" {...bind("category")} />
        <Field label="Other names, separated by commas" {...bind("aliases")} />
        <datalist id="ingredient-categories">
          {categories.map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <Field label="Price ($)" inputMode="decimal" {...bind("price")} />
        <Field label="For amount" inputMode="decimal" placeholder="1" {...bind("amount")} />
        <Select label="Unit" {...bind("unit")}>
          <option value="">None</option>
          {unitOptions}
        </Select>
      </div>
      <div className="grid grid-cols-2 items-end gap-4 lg:grid-cols-4">
        <Field label="1 cup weighs (g)" inputMode="decimal" {...bind("cupWeight")} />
        <Field label="One weighs (g)" inputMode="decimal" {...bind("eachWeight")} />
        <Select label="Show amounts in" {...bind("system")}>
          <option value="auto">My setting</option>
          <option value="metric">Metric</option>
          <option value="imperial">Imperial</option>
        </Select>
        <Select label="Always use unit" {...bind("defaultUnit")}>
          <option value="">Automatic</option>
          {unitOptions}
        </Select>
      </div>
      <TextArea label="Notes" {...bind("notes")} />

      {failure && (
        <p role="alert" className="text-danger">
          {failure.message}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" busy={busy}>
          Save
        </Button>
        {ingredient && !ingredient.verified && (
          <Button
            disabled={busy}
            onClick={() => {
              submit(true);
            }}
          >
            Save & verify
          </Button>
        )}
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        {ingredient && (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              if (confirming) remove.mutate(ingredient.id, { onSuccess: onClose });
              else setConfirming(true);
            }}
            onBlur={() => {
              setConfirming(false);
            }}
          >
            {confirming ? "Tap again to delete" : "Delete"}
          </Button>
        )}
      </div>
    </form>
  );
}
