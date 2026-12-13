import { type ReactNode, useId } from "react";
import { DragHandle, type DragProps } from "@/components/DragHandle";
import { Button } from "@/components/ui/Button";
import { Combobox, type Suggestion } from "@/components/ui/Combobox";
import { Field } from "@/components/ui/Field";
import { unitWords } from "@/lib/units/parse";

/** Exactly what is in the boxes. Parsed on save, so nothing typed is ever rejected. */
export type LineText = { min: string; max: string; unit: string; name: string; prep: string };

type Props = {
  value: LineText;
  onChange: (value: LineText) => void;
  onDone: () => void;
  drag: DragProps;
  suggestions: readonly Suggestion[];
  onPick: (suggestion: Suggestion) => void;
  errors?: { min?: string | undefined; max?: string | undefined };
  /** What the name links to. */
  status?: ReactNode;
  onRemove: () => void;
  /** More controls, before the buttons. */
  children?: ReactNode;
};

/** `IngredientRow` while it is being edited. Render inside the same `<ul>`. */
export function IngredientRowEditor(props: Props) {
  const { value, onChange, onDone, drag, suggestions, onPick, errors, status, onRemove, children } =
    props;
  const lists = useId();
  const field = (key: keyof LineText, label: string) => ({
    label,
    hideLabel: true,
    placeholder: label,
    value: value[key],
    onChange: (e: { target: { value: string } }) => {
      onChange({ ...value, [key]: e.target.value });
    },
  });
  return (
    <li className="border-t border-line bg-raised py-3 pr-4 first:border-t-0 data-dragging:opacity-50">
      <form
        className="grid grid-cols-[calc(var(--spacing)*11)_1fr_1fr_1fr] gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          onDone();
        }}
      >
        <DragHandle label={value.name || "line"} {...drag} />
        <Field {...field("min", "Amount")} error={errors?.min} list={`${lists}-amounts`} />
        <Field {...field("max", "Up to")} error={errors?.max} />
        <Field
          {...field("unit", "Unit")}
          autoCapitalize="none"
          autoComplete="off"
          list={`${lists}-units`}
        />
        <datalist id={`${lists}-amounts`}>
          <option value="to taste" />
          <option value="pinch" />
        </datalist>
        <datalist id={`${lists}-units`}>
          {unitWords.map((unit) => (
            <option key={unit} value={unit} />
          ))}
        </datalist>
        <div className="col-span-3 col-start-2 flex flex-col gap-1">
          <Combobox
            label="Ingredient or recipe"
            hideLabel
            placeholder="Ingredient or recipe"
            value={value.name}
            onChange={(name) => {
              onChange({ ...value, name });
            }}
            suggestions={suggestions}
            onPick={onPick}
          />
          {status !== undefined && <p className="text-sm text-muted">{status}</p>}
        </div>
        <div className="col-span-3 col-start-2">
          <Field {...field("prep", "Prep note")} />
        </div>
        <div className="col-span-3 col-start-2 flex flex-wrap items-end gap-x-4 gap-y-2">
          {children}
          <div className="ml-auto flex">
            <Button variant="ghost" onClick={onRemove}>
              Remove
            </Button>
            <Button type="submit">Done</Button>
          </div>
        </div>
      </form>
    </li>
  );
}
