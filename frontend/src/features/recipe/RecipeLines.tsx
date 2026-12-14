import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { ErrorText } from "@/components/ErrorText";
import { IngredientRow, IngredientRowSkeleton } from "@/components/IngredientRow";
import { Quantity } from "@/components/Quantity";
import { Button } from "@/components/ui/Button";
import { Hint } from "@/components/ui/Hint";
import { useRecipe } from "@/lib/api/recipes";
import { useSettings } from "@/lib/api/settings";
import type { CostedLine } from "@/lib/api/types/CostedLine";
import {
  costText,
  displayOptions,
  groupLines,
  lineName,
  showCost,
  showLine,
  type UnitView,
} from "@/lib/recipe";

type View = { scale: number; units: UnitView; showCost: boolean };

const addFacts = {
  density: "Add what 1 cup weighs to show this unit",
  eachWeight: "Add what one weighs to show this unit",
};

function Line({ line, ...view }: View & { line: CostedLine }) {
  const { data: settings } = useSettings();
  const shown = showLine(line, displayOptions(settings, view.units), view.scale);
  const problem = line.issues.find((issue) => issue.tone === "missing");
  let cost;
  if (view.showCost && line.cost && !problem) {
    cost = <Quantity {...showCost(line.cost, settings, view.scale)} />;
  } else if (view.showCost && problem) {
    cost = (
      <span className="text-danger">
        <Hint lines={line.issues.map((issue) => issue.message)}>
          {line.cost && line.cost.high > 0 ? `${costText(line.cost, settings, view.scale)}+` : "–"}
        </Hint>
      </span>
    );
  }
  const prep = [line.prep_note, line.optional && "(optional)"].filter(Boolean).join(" ");
  const sub = line.sub_recipe_id;
  return (
    <IngredientRow
      name={lineName(line)}
      quantity={shown}
      to={sub === null ? undefined : `/recipes/${sub}`}
      prep={prep || undefined}
      cost={cost}
      flag={shown?.missing && { tone: "missing", text: addFacts[shown.missing] }}
    >
      {sub !== null && (
        <SubRecipe
          id={sub}
          {...view}
          scale={(line.batches ?? 1) * view.scale}
          name={lineName(line)}
        />
      )}
    </IngredientRow>
  );
}

/** A sub-recipe's own lines, scaled to the amount used. Loaded when opened. */
function SubRecipe({ id, name, ...view }: View & { id: number; name: string }) {
  const [open, setOpen] = useState(false);
  const { data, error } = useRecipe(open ? id : undefined);
  const Icon = open ? ChevronDown : ChevronRight;
  return (
    <>
      <div className="-mb-2 -ml-4 print:hidden">
        <Button
          variant="ghost"
          aria-expanded={open}
          aria-label={`${open ? "Hide" : "Show"} ingredients of ${name}`}
          onClick={() => {
            setOpen(!open);
          }}
        >
          <Icon aria-hidden className="size-4" />
          {open ? "Hide ingredients" : "Show ingredients"}
        </Button>
      </div>
      {open && (
        <div className="-mr-4 border-l-2 border-line">
          {data ? (
            <RecipeLines lines={data.lines} {...view} />
          ) : (
            <ul>{error ? <ErrorText error={error} /> : <IngredientRowSkeleton />}</ul>
          )}
        </div>
      )}
    </>
  );
}

export function RecipeLines({ lines, ...view }: View & { lines: readonly CostedLine[] }) {
  return groupLines(lines).map((group, g) => (
    <div key={g} className="border-t border-line first:border-t-0">
      {group.label !== null && <h3 className="px-4 pt-3 font-semibold">{group.label}</h3>}
      <ul>
        {group.lines.map((line, i) => (
          <Line key={i} line={line} {...view} />
        ))}
      </ul>
    </div>
  ));
}
