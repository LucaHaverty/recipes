import type { Ingredient } from "./api/types/Ingredient";
import type { RecipeSummary } from "./api/types/RecipeSummary";
import { recipeTitle } from "./recipe";
import { toSingular } from "./units/count";

/** What a line can point at. */
export type Target = { kind: "ingredient" | "recipe"; id: number };

const key = (name: string) => toSingular(name.trim().toLowerCase());

export type Known = { target: Target; name: string; names: string[] };

export function knownNames(
  ingredients: readonly Ingredient[],
  recipes: readonly RecipeSummary[],
  self: number | undefined,
): Known[] {
  return [
    ...ingredients
      .filter((i) => i.name !== null)
      .map((i) => ({
        target: { kind: "ingredient" as const, id: i.id },
        name: i.name ?? "",
        names: [i.name ?? "", ...(i.aliases ?? [])].map(key),
      })),
    ...recipes
      .filter((r) => r.title !== null && r.id !== self)
      .map((r) => ({
        target: { kind: "recipe" as const, id: r.id },
        name: recipeTitle(r),
        names: [key(recipeTitle(r))],
      })),
  ];
}

/** The ingredient or recipe with this name, allowing for case, plurals and other names. */
export function findTarget(name: string, known: readonly Known[]): Target | undefined {
  const wanted = key(name);
  if (!wanted) return undefined;
  return (known.find((k) => k.names[0] === wanted) ?? known.find((k) => k.names.includes(wanted)))
    ?.target;
}

/** Fits the suggestions of a `Combobox`. */
type Match = { key: string; label: string; hint?: string; target: Target };

/** Names starting with `typed` first, then names containing every word of it. */
export function suggest(typed: string, known: readonly Known[]): Match[] {
  const wanted = typed.trim().toLowerCase();
  if (!wanted) return [];
  const words = wanted.split(/\s+/);
  const found = known.filter((k) => words.every((word) => k.names.some((n) => n.includes(word))));
  const starts = (k: Known) => Number(!k.name.toLowerCase().startsWith(wanted));
  return found
    .sort((a, b) => starts(a) - starts(b) || a.name.length - b.name.length)
    .slice(0, 8)
    .map(({ target, name }) => ({
      key: `${target.kind}-${target.id}`,
      label: name,
      target,
      ...(target.kind === "recipe" && { hint: "Recipe" }),
    }));
}
