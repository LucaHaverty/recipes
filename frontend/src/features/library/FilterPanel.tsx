import { Checkbox } from "@/components/ui/Checkbox";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { TagToggle } from "@/components/ui/Tag";
import { useIngredients } from "@/lib/api/ingredients";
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
  const used = ingredients.filter((i) => i.used_in > 0 || i.id === value.uses);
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
      <Select
        label="Uses ingredient"
        value={value.uses}
        onChange={(e) => {
          onChange({ uses: Number(e.target.value) });
        }}
      >
        <option value={0}>Any</option>
        {used.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name ?? "Unnamed ingredient"}
          </option>
        ))}
      </Select>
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
