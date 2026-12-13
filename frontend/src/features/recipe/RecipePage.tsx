import { Heart, Pencil } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { ErrorText } from "@/components/ErrorText";
import { Markdown } from "@/components/Markdown";
import { Rating } from "@/components/Rating";
import { TimerButton } from "@/components/TimerBar";
import { Button, LinkButton } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Message } from "@/components/ui/Message";
import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tag } from "@/components/ui/Tag";
import { useDeleteRecipe, useFavoriteRecipe, useRateRecipe, useRecipe } from "@/lib/api/recipes";
import { useShopRecipe } from "@/lib/api/shopping";
import type { RecipeDetail } from "@/lib/api/types/RecipeDetail";
import { hasCost, minutesText, recipeTitle } from "@/lib/recipe";
import { CostPanel } from "./CostPanel";
import { downloadJson, downloadMarkdown } from "./exporting";
import { Photos } from "./Photos";
import { RecipeLines } from "./RecipeLines";
import { ScaleControls } from "./ScaleControls";
import { useView } from "./useView";

/** "25 min active, 1 h 55 min total", with sub-recipes' time after it when there is any. */
function timeText({ cost, ...recipe }: RecipeDetail) {
  const active = recipe.active_minutes ?? 0;
  const total = active + (recipe.passive_minutes ?? 0);
  const withSubs = cost.active_minutes + cost.passive_minutes;
  const facts = [];
  if (active > 0 && active !== total) facts.push(`${minutesText(active)} active`);
  if (total > 0) facts.push(`${minutesText(total)} total`);
  if (withSubs > total) facts.push(`${minutesText(withSubs)} with sub-recipes`);
  return facts.join(", ");
}

const isLink = (source: string) => /^https?:\/\//.test(source);

export function RecipePage() {
  const id = Number(useParams().id);
  const { data: recipe, error } = useRecipe(id);
  if (error && !recipe) {
    return (
      <Panel title="Recipe">
        <Message
          tone="error"
          title="Could not load this recipe"
          action={<LinkButton to="/">All recipes</LinkButton>}
        >
          {error.message}
        </Message>
      </Panel>
    );
  }
  if (!recipe) return <Skeleton width="half" />;
  return <Recipe key={recipe.id} recipe={recipe} />;
}

/** Adds the ingredients at the scale on screen. */
function ToShoppingList({ id, scale }: { id: number; scale: number }) {
  const add = useShopRecipe();
  return (
    <span className="flex items-center print:hidden">
      <ErrorText error={add.error} />
      {add.isSuccess ? (
        <LinkButton to="/shopping" variant="ghost">
          Added, see list
        </LinkButton>
      ) : (
        <Button
          variant="ghost"
          busy={add.isPending}
          onClick={() => {
            add.mutate({ id, scale });
          }}
        >
          Add to shopping list
        </Button>
      )}
    </span>
  );
}

function Recipe({ recipe }: { recipe: RecipeDetail }) {
  const view = useView();
  const navigate = useNavigate();
  const rate = useRateRecipe();
  const favorite = useFavoriteRecipe();
  const remove = useDeleteRecipe();
  const title = recipeTitle(recipe);
  const time = timeText(recipe);
  const loved = recipe.is_favorite ?? false;
  const url = `/recipes/${recipe.id}`;

  return (
    <article className="flex flex-col gap-4 lg:gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-title font-semibold wrap-anywhere">{title}</h1>
          <div className="flex shrink-0 print:hidden">
            <Button
              size="icon"
              variant="ghost"
              aria-label="Favorite"
              aria-pressed={loved}
              onClick={() => {
                favorite.mutate({ id: recipe.id, favorite: !loved });
              }}
            >
              <Heart aria-hidden className={loved ? "size-5 fill-current text-ink" : "size-5"} />
            </Button>
            <LinkButton to={`${url}/edit`} size="icon" variant="ghost" aria-label="Edit recipe">
              <Pencil aria-hidden className="size-5" />
            </LinkButton>
          </div>
        </div>
        {recipe.description !== null && <p>{recipe.description}</p>}
        {time && <p className="text-muted">{time}</p>}
        {recipe.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {recipe.tags.map((tag) => (
              <Link key={tag} to={`/?tag=${encodeURIComponent(tag)}`}>
                <Tag>{tag}</Tag>
              </Link>
            ))}
          </div>
        )}
        <div className="print:hidden">
          <Rating
            value={recipe.rating}
            onChange={(rating) => {
              rate.mutate({ id: recipe.id, rating });
            }}
          />
        </div>
        <ErrorText error={rate.error ?? favorite.error} />
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
          <Photos images={recipe.images} title={title} />
          <Panel
            title="Ingredients"
            action={recipe.lines.length > 0 && <ToShoppingList id={recipe.id} scale={view.scale} />}
          >
            <div className="border-b border-line print:hidden">
              <ScaleControls
                servings={recipe.servings}
                servingsUnit={recipe.servings_unit}
                scale={view.scale}
                units={view.units}
                onScale={(scale) => {
                  view.set({ scale });
                }}
                onUnits={(units) => {
                  view.set({ units });
                }}
              />
            </div>
            {recipe.lines.length === 0 ? (
              <Message
                title="No ingredients yet"
                action={<LinkButton to={`${url}/edit`}>Add ingredients</LinkButton>}
              />
            ) : (
              <RecipeLines
                lines={recipe.lines}
                scale={view.scale}
                units={view.units}
                showCost={hasCost(recipe.cost)}
              />
            )}
          </Panel>
          {recipe.lines.length > 0 && <CostPanel recipe={recipe} scale={view.scale} />}
        </div>

        <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
          {recipe.steps.length > 0 && (
            <Panel
              title="Steps"
              action={
                <span className="print:hidden">
                  <LinkButton to={`${url}/cook${view.search}`} variant="ghost">
                    Cook
                  </LinkButton>
                </span>
              }
            >
              <ol>
                {recipe.steps.map((step, i) => (
                  <li key={i} className="flex gap-3 border-t border-line p-4 first:border-t-0">
                    <span className="w-6 shrink-0 font-semibold tabular-nums">{i + 1}</span>
                    <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
                      <Markdown>{step.text ?? ""}</Markdown>
                      {step.timer_minutes !== null && step.timer_minutes > 0 && (
                        <div className="print:hidden">
                          <TimerButton
                            label={`${title}, step ${i + 1}`}
                            minutes={step.timer_minutes}
                          />
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </Panel>
          )}
          {recipe.notes !== null && (
            <Panel title="Notes">
              <div className="p-4">
                <Markdown>{recipe.notes}</Markdown>
              </div>
            </Panel>
          )}
          {recipe.source !== null && (
            <p className="wrap-anywhere text-muted">
              From{" "}
              {isLink(recipe.source) ? (
                <a
                  href={recipe.source}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent underline"
                >
                  {new URL(recipe.source).hostname.replace(/^www\./, "")}
                </a>
              ) : (
                recipe.source
              )}
            </p>
          )}
          {recipe.used_in.length > 0 && (
            <Panel
              title={`Used in ${recipe.used_in.length === 1 ? "1 recipe" : `${recipe.used_in.length} recipes`}`}
            >
              <ul>
                {recipe.used_in.map((parent) => (
                  <li key={parent.id} className="border-t border-line first:border-t-0">
                    <Link
                      to={`/recipes/${parent.id}`}
                      className="flex min-h-12 items-center px-4 text-accent hover:underline"
                    >
                      {recipeTitle(parent)}
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>

      <footer className="flex flex-wrap gap-2 border-t border-line pt-4 print:hidden">
        <LinkButton to={`/recipes/new?from=${recipe.id}`} variant="ghost">
          Duplicate
        </LinkButton>
        <Button
          variant="ghost"
          onClick={() => {
            window.print();
          }}
        >
          Print
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            downloadMarkdown(recipe);
          }}
        >
          Export Markdown
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            downloadJson(recipe);
          }}
        >
          Export JSON
        </Button>
        <ConfirmButton
          confirm="Delete for good"
          disabled={remove.isPending}
          onConfirm={() => {
            remove.mutate(recipe.id, { onSuccess: () => void navigate("/") });
          }}
        >
          Delete
        </ConfirmButton>
        <ErrorText error={remove.error} />
      </footer>
    </article>
  );
}
