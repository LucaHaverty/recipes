import { Plus, SlidersHorizontal } from "lucide-react";
import { memo, useDeferredValue, useMemo } from "react";
import { RecipeCard, RecipeCardSkeleton } from "@/components/RecipeCard";
import { Button, LinkButton } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { Message } from "@/components/ui/Message";
import { Panel } from "@/components/ui/Panel";
import { Sheet } from "@/components/ui/Sheet";
import { photoUrl, useRecipes } from "@/lib/api/recipes";
import { useSettings } from "@/lib/api/settings";
import type { RecipeSummary } from "@/lib/api/types/RecipeSummary";
import type { Settings } from "@/lib/api/types/Settings";
import { costText, hasCost, minutesText, recipeTitle } from "@/lib/recipe";
import { useUrlState } from "@/lib/useUrlState";
import { FilterPanel } from "./FilterPanel";
import { QuickTags } from "./QuickTags";
import {
  applyFilters,
  countFilters,
  countTags,
  noFilters,
  quickTags,
  readFilters,
  type Sort,
  sorts,
  totalMinutes,
  writeFilters,
} from "./filters";

const grid = "grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4 xl:grid-cols-4";

type CardProps = { recipe: RecipeSummary; settings: Settings | undefined };

/** Memoized so that typing only redraws what comes or goes. */
const Card = memo(function Card({ recipe, settings }: CardProps) {
  const { cost } = recipe;
  const minutes = totalMinutes(recipe);
  const known = hasCost(cost) && cost.total.high > 0;
  const [cover] = recipe.images;
  return (
    <RecipeCard
      to={`/recipes/${recipe.id}`}
      title={recipeTitle(recipe)}
      image={cover && { small: photoUrl(cover.thumb), full: photoUrl(cover.full) }}
      time={minutes > 0 ? minutesText(minutes) : undefined}
      cost={
        known
          ? cost.per_serving
            ? `${costText(cost.per_serving, settings)} per serving`
            : costText(cost.total, settings)
          : undefined
      }
      costIncomplete={known && cost.incomplete}
      favorite={recipe.is_favorite ?? false}
      tags={recipe.tags}
    />
  );
});

export function LibraryPage() {
  const { data: recipes, error, refetch } = useRecipes();
  const { data: settings } = useSettings();
  const [filters, change] = useUrlState(readFilters, writeFilters);
  // Typing stays quick even when filtering a long list is not.
  const deferred = useDeferredValue(filters);
  const shown = useMemo(() => applyFilters(recipes ?? [], deferred), [recipes, deferred]);
  const tags = useMemo(() => countTags(recipes ?? [], deferred), [recipes, deferred]);
  const quick = useMemo(() => quickTags(recipes ?? [], tags, deferred), [recipes, tags, deferred]);
  const active = countFilters(filters);
  const panel = <FilterPanel value={filters} onChange={change} tags={tags} />;

  let content;
  if (recipes === undefined) {
    content = error ? (
      <Message
        tone="error"
        title="Could not load recipes"
        action={<Button onClick={() => void refetch()}>Try again</Button>}
      >
        {error.message}
      </Message>
    ) : (
      <div className={grid}>
        <RecipeCardSkeleton />
        <RecipeCardSkeleton />
      </div>
    );
  } else if (recipes.length === 0) {
    content = (
      <Message
        title="No recipes yet"
        action={<LinkButton to="/recipes/new">Add your first recipe</LinkButton>}
      >
        Type one in, or paste its ingredients and steps.
      </Message>
    );
  } else if (shown.length === 0) {
    content = (
      <Message
        title="Nothing matches"
        action={
          <Button
            onClick={() => {
              change({ ...noFilters, sort: filters.sort });
            }}
          >
            Show all recipes
          </Button>
        }
      />
    );
  } else {
    content = (
      <div className={grid}>
        {shown.map((recipe) => (
          <Card key={recipe.id} recipe={recipe} settings={settings} />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-title font-semibold">Recipes</h1>
        <LinkButton to="/recipes/new" variant="primary">
          <Plus aria-hidden className="size-4" />
          New recipe
        </LinkButton>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[calc(var(--spacing)*72)_1fr] lg:gap-6">
        <aside className="hidden lg:block">
          <Panel title="Filters">{panel}</Panel>
        </aside>
        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid grid-cols-[1fr_auto] gap-3 sm:grid-cols-[1fr_auto_auto]">
            <div className="col-span-full sm:col-span-1">
              <Field
                label="Search recipes"
                hideLabel
                type="search"
                placeholder="Search titles, ingredients and notes"
                value={filters.q}
                onChange={(e) => {
                  change({ q: e.target.value });
                }}
              />
            </div>
            <Select
              label="Sort by"
              hideLabel
              value={filters.sort}
              onChange={(e) => {
                change({ sort: e.target.value as Sort });
              }}
            >
              {sorts.map((sort) => (
                <option key={sort.value} value={sort.value}>
                  {sort.label}
                </option>
              ))}
            </Select>
            <div className="lg:hidden">
              <Sheet
                title="Filters"
                done={`Show ${shown.length}`}
                trigger={
                  <Button>
                    <SlidersHorizontal aria-hidden className="size-4" />
                    Filters{active > 0 && ` (${active})`}
                  </Button>
                }
              >
                {panel}
              </Sheet>
            </div>
          </div>
          <QuickTags tags={quick} picked={filters.tags} excluded={filters.not} onChange={change} />
          {recipes !== undefined && recipes.length > 0 && (
            <p role="status" className="text-sm text-muted">
              {shown.length === recipes.length
                ? `${recipes.length} recipes`
                : `${shown.length} of ${recipes.length} recipes`}
            </p>
          )}
          {content}
        </div>
      </div>
    </div>
  );
}
