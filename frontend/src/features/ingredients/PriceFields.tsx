import { Checkbox } from "@/components/ui/Checkbox";
import { Field, Select } from "@/components/ui/Field";
import { useStoreName } from "@/lib/api/settings";
import type { Unit } from "@/lib/api/types/Unit";
import { unitNames } from "@/lib/units/units";
import type { PriceDraft, PriceErrors } from "./priceDraft";

export const unitOptions = unitNames.map((unit) => <option key={unit}>{unit}</option>);

type Props = {
  value: PriceDraft;
  errors: PriceErrors;
  onChange: (value: PriceDraft) => void;
  hideLabels?: boolean;
};

/** Price, amount, unit and availability at the selected store. */
export function PriceFields({ value, errors, onChange, hideLabels = false }: Props) {
  const store = useStoreName();
  return (
    <div className="grid grid-cols-3 gap-x-3 gap-y-1">
      <Field
        label="Price ($)"
        hideLabel={hideLabels}
        placeholder={hideLabels ? "Price" : ""}
        inputMode="decimal"
        value={value.price}
        error={errors.price}
        onChange={(e) => {
          onChange({ ...value, price: e.target.value });
        }}
      />
      <Field
        label="For amount"
        hideLabel={hideLabels}
        placeholder="1"
        inputMode="decimal"
        value={value.amount}
        error={errors.amount}
        onChange={(e) => {
          onChange({ ...value, amount: e.target.value });
        }}
      />
      <Select
        label="Unit"
        hideLabel={hideLabels}
        value={value.unit}
        onChange={(e) => {
          onChange({ ...value, unit: e.target.value as Unit | "" });
        }}
      >
        <option value="">Unit</option>
        {unitOptions}
      </Select>
      <div className="col-span-3">
        <Checkbox
          checked={value.unavailable}
          onChange={(unavailable) => {
            onChange({ ...value, unavailable });
          }}
        >
          Unavailable at {store}
        </Checkbox>
      </div>
    </div>
  );
}
