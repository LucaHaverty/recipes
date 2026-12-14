import { Checkbox } from "@/components/ui/Checkbox";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { Picked, TagToggle } from "@/components/ui/Tag";
import { useIngredients } from "@/lib/api/ingredients";
import type { Ingredient } from "@/lib/api/types/Ingredient";
import { countFilters, cycleTag, type Filters, groupTags, noFilters } from "./filters";

type Props = {
  value: Filters;
  onChange: (change: Partial<Filters>) => void;
  tags: readonly { tag: string; count: number }[];
};

const limits = {
  time: { label: "Total time", options: [15, 30, 45, 60, 120].map((n) => [n, `Up to ${n} min`]) },
  active: { label: "Active time", options: [10, 20, 30, 60].map((n) => [n, `Up to ${n} min`]) },
  cost: {
    label: "Cost per serving",
    options: [1, 2, 3, 5, 10].map((n) => [n, `Up to $${n}`]),
  },
  rating: { label: "Rating", options: [5, 4, 3].map((n) => [n, n === 5 ? "5" : `${n} or more`]) },
} as const;

/** Everything except the search box and the order. Used in the sidebar and in the phone sheet. */
export function FilterPanel({ value, onChange, tags }: Props) {
  const { data: ingredients = [] } = useIngredients();
  const used = ingredients.filter((i) => i.used_in > 0 && !value.uses.includes(i.id));
  const name = (i: Ingredient | undefined) => i?.name ?? "Unnamed ingredient";
  return (
    <div className="flex flex-col gap-4 p-4">
      {tags.length > 0 && (
        <div className="flex flex-col gap-3">
          <Segmented
            label="Match tags"
            options={[
              { value: "all", label: "All tags" },
              { value: "any", label: "Any tag" },
            ]}
            value={value.any ? "any" : "all"}
            onChange={(match) => {
              onChange({ any: match === "any" });
            }}
          />
          {groupTags(tags).map(({ group, tags: members }) => (
            <div key={group} role="group" aria-label={group || "Tags"}>
              {group && <p className="pb-1 text-sm text-muted first-letter:uppercase">{group}</p>}
              <div className="flex flex-wrap gap-2">
                {members.map(({ tag, label, count }) => (
                  <TagToggle
                    key={tag}
                    state={
                      value.tags.includes(tag) ? "on" : value.not.includes(tag) ? "not" : "off"
                    }
                    count={count}
                    onClick={() => {
                      onChange(cycleTag(value, tag));
                    }}
                  >
                    {label}
                  </TagToggle>
                ))}
              </div>
            </div>
          ))}
          <p className="text-sm text-muted">Tap a tag twice to leave it out.</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        {(["time", "active", "cost", "rating"] as const).map((key) => (
          <Select
            key={key}
            label={limits[key].label}
            value={value[key]}
            onChange={(e) => {
              onChange({ [key]: Number(e.target.value) });
            }}
          >
            <option value={0}>Any</option>
            {limits[key].options.map(([amount, label]) => (
              <option key={amount} value={amount}>
                {label}
              </option>
            ))}
          </Select>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <Select
          label="Uses ingredient"
          // Each pick joins the list below, so this is always ready for the next.
          value={0}
          onChange={(e) => {
            onChange({ uses: [...value.uses, Number(e.target.value)] });
          }}
        >
          <option value={0}>{value.uses.length > 0 ? "And also" : "Any"}</option>
          {used.map((i) => (
            <option key={i.id} value={i.id}>
              {name(i)}
            </option>
          ))}
        </Select>
        {value.uses.length > 0 && (
          <ul aria-label="Ingredients it must use" className="flex flex-wrap gap-2">
            {value.uses.map((id) => (
              <li key={id}>
                <Picked
                  what="Remove"
                  onRemove={() => {
                    onChange({ uses: value.uses.filter((other) => other !== id) });
                  }}
                >
                  {name(ingredients.find((i) => i.id === id))}
                </Picked>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <Checkbox
          checked={value.favorite}
          onChange={(favorite) => {
            onChange({ favorite });
          }}
        >
          Favorites only
        </Checkbox>
        <Checkbox
          checked={value.costed}
          onChange={(costed) => {
            onChange({ costed });
          }}
        >
          Hide incomplete costs
        </Checkbox>
      </div>
      {countFilters(value) > 0 && (
        <Button
          onClick={() => {
            onChange({ ...noFilters, q: value.q, sort: value.sort });
          }}
        >
          Clear filters
        </Button>
      )}
    </div>
  );
}
