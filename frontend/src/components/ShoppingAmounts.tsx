import { Fragment } from "react";
import { Quantity } from "@/components/Quantity";
import { useSettings } from "@/lib/api/settings";
import type { ShoppingItem } from "@/lib/api/types/ShoppingItem";
import { displayOptions } from "@/lib/recipe";
import { showAmount, toFacts } from "@/lib/units/display";

/** "2 cloves + 10 g", with a space after it. Nothing when no amount is known. */
export function ShoppingAmounts({ item }: { item: ShoppingItem }) {
  const { data: settings } = useSettings();
  return item.amounts.map(({ kind, min, max, entered_unit }, i) => (
    <Fragment key={i}>
      {i > 0 && "+ "}
      <span className="font-semibold tabular-nums">
        <Quantity
          {...showAmount(
            { min, max, kind },
            { enteredUnit: entered_unit, override: null },
            toFacts(item),
            displayOptions(settings),
          )}
        />
      </span>{" "}
    </Fragment>
  ));
}
