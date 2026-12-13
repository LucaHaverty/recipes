import { Plus } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useSearchParams } from "react-router";
import { StorePicker } from "@/components/StorePicker";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Message } from "@/components/ui/Message";
import { Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { Skeleton } from "@/components/ui/Skeleton";
import { useIngredients } from "@/lib/api/ingredients";
import type { Ingredient } from "@/lib/api/types/Ingredient";
import { type Filter, filterIngredients, filters } from "./filter";
import { IngredientForm } from "./IngredientForm";
import { PriceList } from "./PriceList";
import { IngredientTableRow } from "./IngredientTableRow";

const columns = ["Category", "Price", "1 cup weighs", "One weighs"];

export function IngredientsPage() {
  const { data, error, refetch } = useIngredients();
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState<number | "new">();
  const search = params.get("q") ?? "";
  const pricing = params.has("prices");
  const filter = filters.find((f) => f.value === params.get("show"))?.value ?? "all";

  const show = (next: { q?: string; show?: Filter; pricing?: boolean }) => {
    const merged = { q: search, show: filter, pricing, ...next };
    const query = new URLSearchParams();
    if (merged.q) query.set("q", merged.q);
    if (merged.show !== "all") query.set("show", merged.show);
    if (merged.pricing) query.set("prices", "");
    setParams(query, { replace: true });
  };
  const close = () => {
    setEditing(undefined);
  };
  const categories = [...new Set(data?.map((i) => i.category).filter((c) => c !== null))].sort();
  const shown = data && filterIngredients(data, filter, search);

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
          editing === ingredient.id ? (
            <tr key={ingredient.id} className="border-t border-line bg-raised">
              <td colSpan={columns.length + 2}>
                <IngredientForm ingredient={ingredient} categories={categories} onClose={close} />
              </td>
            </tr>
          ) : (
            <IngredientTableRow
              key={ingredient.id}
              ingredient={ingredient}
              onEdit={() => {
                setEditing(ingredient.id);
              }}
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
  } else if (shown.length > 0) {
    content = pricing ? <PriceList ingredients={shown} /> : table(shown);
  } else if (data.length === 0) {
    content = <Message title="No ingredients yet">Add one with just a name to start.</Message>;
  } else {
    const showAll = () => {
      show({ q: "", show: "all" });
    };
    content = (
      <Message title="Nothing matches" action={<Button onClick={showAll}>Show all</Button>} />
    );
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
        <Button
          aria-pressed={pricing}
          onClick={() => {
            show({ pricing: !pricing });
          }}
        >
          {pricing ? "Done" : "Set prices"}
        </Button>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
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
            show({ show: next });
          }}
        />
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
