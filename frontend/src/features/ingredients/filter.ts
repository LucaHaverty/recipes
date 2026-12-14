import type { Ingredient } from "@/lib/api/types/Ingredient";

export const filters = [
  { value: "all", label: "All" },
  { value: "needs-data", label: "Needs data" },
  { value: "no-price", label: "No price" },
  { value: "unverified", label: "Unverified" },
] as const;
export type Filter = (typeof filters)[number]["value"];

/** No usable price at the selected store, though it is sold there. */
const noPrice = (i: Ingredient) => i.price_per_base === null && !i.unavailable;

/** No price, or no way to convert between units. */
const needsData = (i: Ingredient) =>
  noPrice(i) || (i.density_g_per_ml === null && i.each_weight_g === null);

export const sorts = [
  { value: "name", label: "By name" },
  { value: "used", label: "Most used" },
  { value: "category", label: "By category" },
  { value: "price", label: "Highest price" },
] as const;
export type Sort = (typeof sorts)[number]["value"];

/** The list arrives by name, and sorting keeps that order among equals. Unknown values go last. */
const order: Record<Sort, (a: Ingredient, b: Ingredient) => number> = {
  name: () => 0,
  used: (a, b) => b.used_in - a.used_in,
  category: (a, b) => (a.category ?? "\uffff").localeCompare(b.category ?? "\uffff"),
  price: (a, b) => (b.price_per_base ?? -1) - (a.price_per_base ?? -1),
};

export const sortIngredients = (list: readonly Ingredient[], sort: Sort) =>
  [...list].sort(order[sort]);

export function filterIngredients(all: readonly Ingredient[], filter: Filter, search: string) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return all.filter((i) => {
    if (filter === "needs-data" && !needsData(i)) return false;
    if (filter === "no-price" && !noPrice(i)) return false;
    if (filter === "unverified" && i.verified) return false;
    const text = [i.name, i.category, ...(i.aliases ?? [])].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
