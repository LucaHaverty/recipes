import { useState } from "react";
import { Field } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { type UnitView, unitViews } from "@/lib/recipe";
import { editText, parseAmount } from "@/lib/units/fraction";

const scales = [
  { value: "0.5", label: "½×" },
  { value: "1", label: "1×" },
  { value: "2", label: "2×" },
  { value: "3", label: "3×" },
];

type Props = {
  servings: number | null;
  servingsUnit: string | null;
  scale: number;
  onScale: (scale: number) => void;
  units: UnitView;
  onUnits: (units: UnitView) => void;
};

/** How much to make and how to show it. Neither is saved. */
export function ScaleControls({ servings, servingsUnit, scale, onScale, units, onUnits }: Props) {
  const per = servings === null || servings === 0 ? 1 : servings;
  const label = servings === null ? "Multiply by" : (servingsUnit ?? "Servings");
  const shown = editText(scale * per);
  // Only differs from `shown` while typing.
  const [typed, setTyped] = useState<string>();
  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="grid grid-cols-[1fr_2fr] items-end gap-3">
        <Field
          label={label.charAt(0).toUpperCase() + label.slice(1)}
          inputMode="decimal"
          value={typed ?? shown}
          onChange={(e) => {
            setTyped(e.target.value);
            const amount = parseAmount(e.target.value);
            if (amount) onScale(amount / per);
          }}
          onBlur={() => {
            setTyped(undefined);
          }}
        />
        <Segmented
          label="Scale"
          options={scales}
          value={String(scale)}
          onChange={(value) => {
            onScale(Number(value));
          }}
        />
      </div>
      <Segmented label="Units" options={unitViews} value={units} onChange={onUnits} />
    </div>
  );
}
