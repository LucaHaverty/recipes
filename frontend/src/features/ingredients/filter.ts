import type { Ingredient } from "@/lib/api/types/Ingredient";

export const filters = [
  { value: "all", label: "All" },
  { value: "needs-data", label: "Needs data" },
  { value: "unverified", label: "Unverified" },
] as const;
export type Filter = (typeof filters)[number]["value"];

/** No usable price where it is sold, or no way to convert between units. */
const needsData = (i: Ingredient) =>
  (i.price_per_base === null && !i.unavailable) ||
  (i.density_g_per_ml === null && i.each_weight_g === null);

export function filterIngredients(all: readonly Ingredient[], filter: Filter, search: string) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return all.filter((i) => {
    if (filter === "needs-data" && !needsData(i)) return false;
    if (filter === "unverified" && i.verified) return false;
    const text = [i.name, i.category, ...(i.aliases ?? [])].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
