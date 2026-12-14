import type { RecipeSummary } from "@/lib/api/types/RecipeSummary";
import { hasCost } from "@/lib/recipe";

export const sorts = [
  { value: "recent", label: "Newest" },
  { value: "title", label: "Title" },
  { value: "time", label: "Quickest" },
  { value: "rating", label: "Highest rated" },
  { value: "cost", label: "Cheapest" },
] as const;
export type Sort = (typeof sorts)[number]["value"];

export type Filters = {
  q: string;
  tags: string[];
  /** Recipes with any of `tags` instead of all of them. */
  any: boolean;
  not: string[];
  favorite: boolean;
  rating: number;
  /** Most minutes. 0 is no limit, here and below. */
  time: number;
  active: number;
  /** Most per serving. */
  cost: number;
  /** Ids of ingredients it must have, all of them. */
  uses: number[];
  /** Hide recipes whose cost is incomplete. */
  costed: boolean;
  sort: Sort;
};

export const noFilters: Filters = {
  q: "",
  tags: [],
  any: false,
  not: [],
  favorite: false,
  rating: 0,
  time: 0,
  active: 0,
  cost: 0,
  uses: [],
  costed: false,
  sort: "recent",
};

export function readFilters(params: URLSearchParams): Filters {
  const number = (key: string) => Math.max(0, Number(params.get(key)) || 0);
  return {
    q: params.get("q") ?? "",
    tags: params.getAll("tag"),
    any: params.has("any"),
    not: params.getAll("not"),
    favorite: params.has("favorite"),
    rating: number("rating"),
    time: number("time"),
    active: number("active"),
    cost: number("cost"),
    uses: params
      .getAll("uses")
      .map(Number)
      .filter((id) => id > 0),
    costed: params.has("costed"),
    sort: sorts.find((s) => s.value === params.get("sort"))?.value ?? "recent",
  };
}

export function writeFilters(filters: Filters) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  for (const tag of filters.tags) params.append("tag", tag);
  for (const tag of filters.not) params.append("not", tag);
  for (const id of filters.uses) params.append("uses", String(id));
  for (const key of ["any", "favorite", "costed"] as const) if (filters[key]) params.set(key, "1");
  for (const key of ["rating", "time", "active", "cost"] as const) {
    if (filters[key] > 0) params.set(key, String(filters[key]));
  }
  if (filters.sort !== "recent") params.set("sort", filters.sort);
  return params;
}

/** How many filters are on, not counting the search box and the order. */
export function countFilters({ tags, not, uses, ...f }: Filters) {
  const others = [f.favorite, f.rating, f.time, f.active, f.cost, f.costed];
  return tags.length + not.length + uses.length + others.filter(Boolean).length;
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export const totalMinutes = ({ cost }: RecipeSummary) => cost.active_minutes + cost.passive_minutes;

/** What one serving costs, or the whole recipe when it has no servings. */
const price = ({ cost }: RecipeSummary) => (cost.per_serving ?? cost.total).low;

function matchesTags(recipe: RecipeSummary, { tags, any, not }: Filters) {
  const has = (tag: string) => recipe.tags.includes(tag);
  if (not.some(has)) return false;
  return tags.length === 0 || (any ? tags.some(has) : tags.every(has));
}

function matches(recipe: RecipeSummary, f: Filters) {
  const text = plain(
    [recipe.title, recipe.description, recipe.notes, ...recipe.tags, ...recipe.line_names].join(
      " ",
    ),
  );
  const minutes = totalMinutes(recipe);
  return (
    plain(f.q)
      .split(/\s+/)
      .every((word) => text.includes(word)) &&
    matchesTags(recipe, f) &&
    (!f.favorite || recipe.is_favorite === true) &&
    (recipe.rating ?? 0) >= f.rating &&
    // A recipe without a time might take any time, so a limit hides it.
    (f.time === 0 || (minutes > 0 && minutes <= f.time)) &&
    (f.active === 0 || (minutes > 0 && recipe.cost.active_minutes <= f.active)) &&
    (f.cost === 0 || (hasCost(recipe.cost) && price(recipe) <= f.cost)) &&
    f.uses.every((id) => recipe.ingredient_ids.includes(id)) &&
    (!f.costed || !recipe.cost.incomplete)
  );
}

/** Unknown values go last in every order. */
const order: Record<Sort, (a: RecipeSummary, b: RecipeSummary) => number> = {
  recent: (a, b) => b.created_at.localeCompare(a.created_at),
  title: (a, b) => (a.title ?? "￿").localeCompare(b.title ?? "￿"),
  time: (a, b) => (totalMinutes(a) || Infinity) - (totalMinutes(b) || Infinity) || 0,
  rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0),
  cost: (a, b) => {
    const cost = (r: RecipeSummary) => (hasCost(r.cost) ? price(r) : Infinity);
    // An incomplete cost is only a lower bound, so it is not comparable.
    return Number(a.cost.incomplete) - Number(b.cost.incomplete) || cost(a) - cost(b) || 0;
  },
};

export const applyFilters = (recipes: readonly RecipeSummary[], filters: Filters) =>
  recipes.filter((recipe) => matches(recipe, filters)).sort(order[filters.sort]);

/**
 * Every tag with how many recipes picking it would show. Excluded tags count the recipes they hide.
 */
export function countTags(recipes: readonly RecipeSummary[], filters: Filters) {
  const counts = new Map<string, number>();
  for (const recipe of recipes) {
    for (const tag of recipe.tags) {
      const others = {
        ...filters,
        not: filters.not.filter((t) => t !== tag),
        tags: filters.any ? [] : filters.tags,
      };
      counts.set(tag, (counts.get(tag) ?? 0) + Number(matches(recipe, others)));
    }
  }
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => a.tag.localeCompare(b.tag));
}

/** "cuisine:italian" is "italian" in the group "cuisine". Most tags have no group. */
function splitTag(tag: string) {
  const [, group = "", label = tag] = /^([^:]*[^:\s])\s*:\s*(\S.*)$/.exec(tag) ?? [];
  return { group, label };
}

/**
 * Tags for the row under the search box: those named like a typed word, then the most used. Leaves
 * out those that would show nothing. Picking one does not move it. `counted` is from `countTags`.
 */
export function quickTags(
  recipes: readonly RecipeSummary[],
  counted: readonly { tag: string; count: number }[],
  filters: Filters,
) {
  const words = plain(filters.q).split(/\s+/).filter(Boolean);
  const named = (tag: string) => words.some((word) => plain(tag).includes(word));
  const used = new Map<string, number>();
  for (const tag of recipes.flatMap((r) => r.tags)) used.set(tag, (used.get(tag) ?? 0) + 1);
  return counted
    .filter(({ tag, count }) => count > 0 || [...filters.tags, ...filters.not].includes(tag))
    .map((tag) => ({ ...tag, label: splitTag(tag.tag).label }))
    .sort(
      (a, b) =>
        Number(named(b.tag)) - Number(named(a.tag)) ||
        (used.get(b.tag) ?? 0) - (used.get(a.tag) ?? 0),
    );
}

/** "cuisine:italian" goes under "cuisine". Tags without a group come first, under "". */
export function groupTags<T extends { tag: string }>(tags: readonly T[]) {
  const groups = new Map<string, (T & { label: string })[]>([["", []]]);
  for (const tag of tags) {
    const { group, label } = splitTag(tag.tag);
    groups.set(group, [...(groups.get(group) ?? []), { ...tag, label }]);
  }
  return [...groups]
    .map(([group, members]) => ({ group, tags: members }))
    .filter(({ tags: members }) => members.length > 0);
}

type TagChoice = Pick<Filters, "tags" | "not">;

export const tagState = ({ tags, not }: TagChoice, tag: string) =>
  tags.includes(tag) ? "on" : not.includes(tag) ? "not" : "off";

/** On or off, for the quick row. An excluded tag goes off. */
export function toggleTag(filters: TagChoice, tag: string): TagChoice {
  const tags = filters.tags.filter((t) => t !== tag);
  const not = filters.not.filter((t) => t !== tag);
  return { not, tags: tagState(filters, tag) === "off" ? [...tags, tag] : tags };
}

/** Off, then included, then excluded, then off again. */
export function cycleTag(filters: Filters, tag: string): Filters {
  const tags = filters.tags.filter((t) => t !== tag);
  const not = filters.not.filter((t) => t !== tag);
  if (filters.tags.includes(tag)) return { ...filters, tags, not: [...not, tag] };
  if (filters.not.includes(tag)) return { ...filters, tags, not };
  return { ...filters, tags: [...tags, tag], not };
}
