import { GripVertical } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

/** Exactly what is in the boxes. Parsed on save, so nothing typed is ever rejected. */
export type LineDraft = { min: string; max: string; unit: string; name: string; prep: string };

type Props = {
  value: LineDraft;
  onChange: (value: LineDraft) => void;
  onDone: () => void;
  busy?: boolean;
  error?: string;
};

/** `IngredientRow` while it is being edited. Render inside the same `<ul>`. */
export function IngredientRowEditor({ value, onChange, onDone, busy = false, error }: Props) {
  const field = (key: keyof LineDraft, label: string) => ({
    label,
    hideLabel: true,
    placeholder: label,
    value: value[key],
    onChange: (e: { target: { value: string } }) => {
      onChange({ ...value, [key]: e.target.value });
    },
  });
  return (
    <li className="border-t border-line bg-raised py-3 pr-4 first:border-t-0">
      <form
        className="grid grid-cols-[calc(var(--spacing)*11)_1fr_1fr_1fr] gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          onDone();
        }}
      >
        <button
          type="button"
          aria-label={`Move ${value.name || "line"}`}
          className="flex h-11 items-center justify-center text-muted"
        >
          <GripVertical aria-hidden className="size-5" />
        </button>
        <Field {...field("min", "Amount")} inputMode="decimal" />
        <Field {...field("max", "Up to")} inputMode="decimal" />
        <Field {...field("unit", "Unit")} />
        <div className="col-span-3 col-start-2">
          <Field {...field("name", "Ingredient or recipe")} error={error} />
        </div>
        <div className="col-span-3 col-start-2 grid grid-cols-[1fr_auto] gap-2">
          <Field {...field("prep", "Prep note")} />
          <Button type="submit" variant="primary" busy={busy}>
            Done
          </Button>
        </div>
      </form>
    </li>
  );
}
