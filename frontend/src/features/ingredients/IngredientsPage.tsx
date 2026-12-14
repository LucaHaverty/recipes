import { Plus } from "lucide-react";
import { type ReactNode, useState } from "react";
import { StorePicker } from "@/components/StorePicker";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { Message } from "@/components/ui/Message";
import { Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { Skeleton } from "@/components/ui/Skeleton";
import { useIngredients } from "@/lib/api/ingredients";
import { useViewer } from "@/lib/api/session";
import type { Ingredient } from "@/lib/api/types/Ingredient";
import { useUrlState } from "@/lib/useUrlState";
import {
  type Filter,
  filterIngredients,
  filters,
  type Sort,
  sortIngredients,
  sorts,
} from "./filter";
import { IngredientForm } from "./IngredientForm";
import { PriceList } from "./PriceList";
import { IngredientTableRow } from "./IngredientTableRow";

const columns = ["Category", "Price", "1 cup weighs", "One weighs", "Used in"];

type View = { q: string; show: Filter; sort: Sort; pricing: boolean };

const read = (params: URLSearchParams): View => ({
  q: params.get("q") ?? "",
  show: filters.find((f) => f.value === params.get("show"))?.value ?? "all",
  sort: sorts.find((s) => s.value === params.get("sort"))?.value ?? "name",
  pricing: params.has("prices"),
});

function write(view: View) {
  const params = new URLSearchParams();
  if (view.q) params.set("q", view.q);
  if (view.show !== "all") params.set("show", view.show);
  if (view.sort !== "name") params.set("sort", view.sort);
  if (view.pricing) params.set("prices", "");
  return params;
}

const scrollTo = (row: HTMLElement | null) => {
  row?.scrollIntoView({ block: "nearest" });
};

export function IngredientsPage() {
  const { data, error, refetch } = useIngredients();
  const { admin, canEdit } = useViewer();
  const [{ q: search, show: filter, sort, pricing }, show] = useUrlState(read, write);
  const [editing, setEditing] = useState<number | "new" | undefined>(
    // Links from recipes open the ingredient that needs fixing.
    () => Number(new URLSearchParams(window.location.search).get("edit")) || undefined,
  );
  const close = () => {
    setEditing(undefined);
  };
  const categories = [...new Set(data?.map((i) => i.category).filter((c) => c !== null))].sort();
  const shown = data && sortIngredients(filterIngredients(data, filter, search), sort);

  const table = (rows: Ingredient[]) => (
    <table className="w-full">
      <thead className="hidden text-left text-sm text-muted lg:table-header-group">
        <tr>
          <th className="py-2 pl-4 font-normal">Name</th>
          {columns.map((column) => (
            <th key={column} className="px-3 font-normal">
              {column}
            </th>
          ))}
          <th>
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody className="max-lg:[&>tr:first-child]:border-t-0">
        {rows.map((ingredient) =>
          editing === ingredient.id && canEdit(ingredient) ? (
            <tr key={ingredient.id} ref={scrollTo} className="border-t border-line bg-raised">
              <td colSpan={columns.length + 2}>
                <IngredientForm ingredient={ingredient} categories={categories} onClose={close} />
              </td>
            </tr>
          ) : (
            <IngredientTableRow
              key={ingredient.id}
              ingredient={ingredient}
              onEdit={
                canEdit(ingredient)
                  ? () => {
                      setEditing(ingredient.id);
                    }
                  : undefined
              }
            />
          ),
        )}
      </tbody>
    </table>
  );

  let content: ReactNode;
  if (error && !data) {
    content = (
      <Message
        tone="error"
        title="Could not load ingredients"
        action={<Button onClick={() => void refetch()}>Try again</Button>}
      >
        {error.message}
      </Message>
    );
  } else if (!shown) {
    content = (
      <div aria-busy className="flex flex-col gap-4 p-4">
        <Skeleton width="half" />
        <Skeleton width="third" />
        <Skeleton width="half" />
      </div>
    );
  } else if (data.length === 0) {
    content = <Message title="No ingredients yet">Add one with just a name to start.</Message>;
  } else {
    const showAll = () => {
      show({ q: "", show: "all" });
    };
    const nothing = (
      <Message title="Nothing matches" action={<Button onClick={showAll}>Show all</Button>} />
    );
    if (pricing && admin) {
      content = (
        <PriceList
          key={[search, filter, sort, data[0]?.store_id].join()}
          ingredients={shown}
          all={data}
          empty={nothing}
        />
      );
    } else content = shown.length > 0 ? table(shown) : nothing;
  }

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-title font-semibold">Ingredients</h1>
        <Button
          variant={editing === undefined ? "primary" : "default"}
          onClick={() => {
            setEditing("new");
          }}
        >
          <Plus aria-hidden className="size-4" />
          Add
        </Button>
      </div>
      <div className="grid grid-cols-[1fr_auto] items-end gap-3 lg:max-w-md">
        <StorePicker />
        {admin && (
          <Button
            aria-pressed={pricing}
            onClick={() => {
              show({ pricing: !pricing });
            }}
          >
            {pricing ? "Done" : "Set prices"}
          </Button>
        )}
      </div>
      <div className="grid gap-3 lg:grid-cols-[2fr_2fr_1fr]">
        <Field
          label="Search ingredients"
          hideLabel
          type="search"
          placeholder="Search"
          value={search}
          onChange={(e) => {
            show({ q: e.target.value });
          }}
        />
        <Segmented
          label="Show"
          options={filters}
          value={filter}
          onChange={(next) => {
            // The ones that hold up the most recipes come first.
            show({ show: next, ...(next === "no-price" && { sort: "used" }) });
          }}
        />
        <Select
          label="Sort by"
          hideLabel
          value={sort}
          onChange={(e) => {
            show({ sort: e.target.value as Sort });
          }}
        >
          {sorts.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>
      {editing === "new" && (
        <Panel title="New ingredient">
          <IngredientForm categories={categories} onClose={close} />
        </Panel>
      )}
      <Panel title={shown ? `${shown.length} of ${data.length} ingredients` : "Ingredients"}>
        {content}
      </Panel>
    </div>
  );
}
