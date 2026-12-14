import { useState } from "react";
import { ErrorText } from "@/components/ErrorText";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Field, Select, TextArea } from "@/components/ui/Field";
import { useDeleteIngredient, useSaveIngredient, useVerifyIngredient } from "@/lib/api/ingredients";
import { useViewer } from "@/lib/api/session";
import type { Ingredient } from "@/lib/api/types/Ingredient";
import { type Draft, type DraftErrors, fromDraft, toDraft } from "./draft";
import { MergeInto } from "./MergeInto";
import { PriceFields, unitOptions } from "./PriceFields";

type Props = {
  /** Leave out to add a new one. */
  ingredient?: Ingredient;
  categories: readonly string[];
  onClose: () => void;
};

export function IngredientForm({ ingredient, categories, onClose }: Props) {
  const [draft, setDraft] = useState(() => toDraft(ingredient));
  const [errors, setErrors] = useState<DraftErrors>({});
  const save = useSaveIngredient();
  const remove = useDeleteIngredient();
  const verify = useVerifyIngredient();
  const { admin } = useViewer();
  const busy = save.isPending || remove.isPending || verify.isPending;

  const submit = (andVerify: boolean) => {
    const { input, errors: found } = fromDraft(draft, ingredient);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    save.mutate({ id: ingredient?.id, input, verify: andVerify }, { onSuccess: onClose });
  };
  const bind = (field: Exclude<keyof Draft, "liquid" | "staple" | "unavailable">) => ({
    value: draft[field],
    error: errors[field],
    onChange: (e: { target: { value: string } }) => {
      setDraft({ ...draft, [field]: e.target.value });
    },
  });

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
      <PriceFields
        value={draft}
        errors={errors}
        onChange={(price) => {
          setDraft({ ...draft, ...price });
        }}
      />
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
      <Checkbox
        checked={draft.liquid}
        onChange={(liquid) => {
          setDraft({ ...draft, liquid });
        }}
      >
        Liquid, so show ml instead of grams in metric
      </Checkbox>
      <Checkbox
        checked={draft.staple}
        onChange={(staple) => {
          setDraft({ ...draft, staple });
        }}
      >
        Staple, so leave it off the shopping list unless I pick it
      </Checkbox>
      <TextArea label="Notes" {...bind("notes")} />

      {admin && ingredient && <MergeInto ingredient={ingredient} onDone={onClose} />}
      <ErrorText error={save.error ?? remove.error ?? verify.error} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" busy={busy}>
          Save
        </Button>
        {admin && ingredient && !ingredient.verified && (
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
        {admin && ingredient?.verified && (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              verify.mutate({ id: ingredient.id, verified: false }, { onSuccess: onClose });
            }}
          >
            Mark unverified
          </Button>
        )}
        {admin && ingredient && (
          <ConfirmButton
            confirm="Tap again to delete"
            disabled={busy}
            onConfirm={() => {
              remove.mutate(ingredient.id, { onSuccess: onClose });
            }}
          >
            Delete
          </ConfirmButton>
        )}
      </div>
    </form>
  );
}
