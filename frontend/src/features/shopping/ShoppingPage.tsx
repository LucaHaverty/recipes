import { Fragment, useMemo } from "react";
import { ErrorText } from "@/components/ErrorText";
import { Quantity } from "@/components/Quantity";
import { QuickAdd } from "@/components/QuickAdd";
import { StorePicker } from "@/components/StorePicker";
import { Button, LinkButton } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Flag } from "@/components/ui/Flag";
import { Message } from "@/components/ui/Message";
import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import { useIngredients } from "@/lib/api/ingredients";
import { useSettings, useStoreName } from "@/lib/api/settings";
import {
  useAddShopping,
  useCheckShopping,
  useRemoveShopping,
  useShopping,
} from "@/lib/api/shopping";
import type { ShoppingItem } from "@/lib/api/types/ShoppingItem";
import { findTarget, knownNames } from "@/lib/match";
import { displayOptions } from "@/lib/recipe";
import { showAmount, toFacts } from "@/lib/units/display";
import { parseLine } from "@/lib/units/parse";

function Item({ item }: { item: ShoppingItem }) {
  const { data: settings } = useSettings();
  const store = useStoreName();
  const check = useCheckShopping();
  const amounts = item.amounts.map(({ kind, min, max, entered_unit }) =>
    showAmount(
      { min, max, kind },
      { enteredUnit: entered_unit, override: null },
      toFacts(item),
      displayOptions(settings),
    ),
  );
  return (
    <li className="border-t border-line first:border-t-0">
      <label className="flex min-h-12 cursor-pointer items-start gap-3 px-4 py-3">
        <input
          type="checkbox"
          checked={item.checked}
          className="mt-0.5 size-5 shrink-0 accent-primary"
          onChange={(e) => {
            check.mutate({ ids: item.ids, checked: e.target.checked });
          }}
        />
        <span className="min-w-0 flex-1">
          <span className={item.checked ? "text-muted line-through" : ""}>
            {amounts.map((amount, i) => (
              <Fragment key={i}>
                {i > 0 && "+ "}
                <span className="font-semibold tabular-nums">
                  <Quantity {...amount} />
                </span>{" "}
              </Fragment>
            ))}
            {item.name ?? "Unnamed ingredient"}
          </span>
          {item.recipes.length > 0 && !item.checked && (
            <span className="block text-sm text-muted">For {item.recipes.join(", ")}</span>
          )}
          {item.unavailable && !item.checked && <Flag tone="missing">Unavailable at {store}</Flag>}
        </span>
      </label>
      <ErrorText error={check.error} />
    </li>
  );
}

const other = "Other";

/** Sections in the order of their names, with uncategorized things last. */
function byCategory(items: readonly ShoppingItem[]) {
  const sections = new Map<string, ShoppingItem[]>();
  for (const item of items) {
    const category = item.category ?? other;
    sections.set(category, [...(sections.get(category) ?? []), item]);
  }
  return [...sections].sort(([a], [b]) =>
    a === other ? 1 : b === other ? -1 : a.localeCompare(b),
  );
}

export function ShoppingPage() {
  const { data: items, error, refetch } = useShopping();
  const { data: ingredients } = useIngredients();
  const add = useAddShopping();
  const remove = useRemoveShopping();
  const known = useMemo(() => knownNames(ingredients ?? [], [], undefined), [ingredients]);
  const wanted = items?.filter((item) => !item.checked) ?? [];
  const done = items?.filter((item) => item.checked) ?? [];
  const ids = (list: ShoppingItem[]) => list.flatMap((item) => item.ids);

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <h1 className="text-title font-semibold">Shopping list</h1>
      <div className="grid items-start gap-4 lg:grid-cols-[2fr_1fr] lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
          {!items && !error && <Skeleton width="half" />}
          {!items && error && (
            <Message
              tone="error"
              title="Could not load the list"
              action={<Button onClick={() => void refetch()}>Try again</Button>}
            >
              {error.message}
            </Message>
          )}
          {items?.length === 0 && (
            <Message
              title="Nothing to buy"
              action={<LinkButton to="/">Choose a recipe</LinkButton>}
            >
              Add things here, or use Add to shopping list on a recipe.
            </Message>
          )}
          {byCategory(wanted).map(([category, list]) => (
            <Panel key={category} title={category}>
              <ul>
                {list.map((item) => (
                  <Item key={item.ids[0]} item={item} />
                ))}
              </ul>
            </Panel>
          ))}
          {done.length > 0 && (
            <Panel
              title={`In the cart (${done.length})`}
              action={
                <Button
                  variant="ghost"
                  busy={remove.isPending}
                  onClick={() => {
                    remove.mutate(ids(done));
                  }}
                >
                  Clear
                </Button>
              }
            >
              <ul>
                {done.map((item) => (
                  <Item key={item.ids[0]} item={item} />
                ))}
              </ul>
            </Panel>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
          <Panel title="Add things">
            <QuickAdd
              label="Add to the list"
              placeholder="2 lb potatoes"
              help="Press Enter to add, or paste several lines."
              onAdd={(text) => {
                const lines = text.split(/\r?\n/).filter((line) => line.trim());
                add.mutate(
                  lines.map((line) => {
                    const { name, min, max, unit } = parseLine(line);
                    return {
                      ingredient_id: findTarget(name, known)?.id ?? null,
                      name,
                      qty_min: min,
                      qty_max: max,
                      entered_unit: unit,
                    };
                  }),
                );
              }}
            />
            <div className="px-4">
              <ErrorText error={add.error ?? remove.error} />
            </div>
          </Panel>
          <StorePicker label="Shopping at" />
          {items && items.length > 0 && (
            <div>
              <ConfirmButton
                confirm="Remove everything"
                onConfirm={() => {
                  remove.mutate(ids(items));
                }}
              >
                Clear the whole list
              </ConfirmButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
