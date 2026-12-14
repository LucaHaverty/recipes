import { Link } from "react-router";
import { CostSummary } from "@/components/CostSummary";
import { ErrorText } from "@/components/ErrorText";
import { Quantity } from "@/components/Quantity";
import { StorePicker } from "@/components/StorePicker";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { useIngredients, useVerifyIngredient } from "@/lib/api/ingredients";
import { useRecipes } from "@/lib/api/recipes";
import { useViewer } from "@/lib/api/session";
import { useSettings } from "@/lib/api/settings";
import type { Issue } from "@/lib/api/types/Issue";
import type { RecipeDetail } from "@/lib/api/types/RecipeDetail";
import { hasCost, showCost } from "@/lib/recipe";

/** Where an issue can be fixed, or nothing when that is for somebody else to do. */
function useFixLink(recipe: RecipeDetail) {
  const { admin, canEdit } = useViewer();
  const { data: ingredients } = useIngredients();
  const { data: recipes } = useRecipes();
  return ({ ingredient_id, recipe_id }: Issue) => {
    if (ingredient_id !== null) {
      const ingredient = ingredients?.find((i) => i.id === ingredient_id);
      return admin || canEdit(ingredient) ? `/ingredients?edit=${ingredient_id}` : undefined;
    }
    const id = recipe_id ?? recipe.id;
    const at = id === recipe.id ? recipe : recipes?.find((r) => r.id === id);
    return canEdit(at) ? `/recipes/${id}/edit` : undefined;
  };
}

/** For when the numbers are already known to be right. The link beside it shows them. */
function Verify({ id, describedBy }: { id: number; describedBy: string }) {
  const verify = useVerifyIngredient();
  return (
    <div className="print:hidden">
      <Button
        busy={verify.isPending}
        aria-describedby={describedBy}
        onClick={() => {
          verify.mutate({ id, verified: true });
        }}
      >
        Verify
      </Button>
      <ErrorText error={verify.error} />
    </div>
  );
}

/** Per serving stays the same at any scale, as more servings are made. */
export function CostPanel({ recipe, scale }: { recipe: RecipeDetail; scale: number }) {
  const { data: settings } = useSettings();
  const { admin } = useViewer();
  const fixLink = useFixLink(recipe);
  const { cost } = recipe;
  const known = hasCost(cost);
  const issues = cost.issues.map((issue, i) => {
    const to = fixLink(issue);
    const id = `cost-issue-${i}`;
    return {
      tone: issue.tone,
      action: admin && issue.tone === "unverified" && issue.ingredient_id !== null && (
        <Verify id={issue.ingredient_id} describedBy={id} />
      ),
      text: to ? (
        <Link id={id} to={to} className="underline underline-offset-4">
          {issue.message}
        </Link>
      ) : (
        issue.message
      ),
    };
  });
  return (
    <Panel title="Cost">
      <div className="flex flex-col gap-3 p-4">
        <CostSummary
          total={known ? showCost(cost.total, settings, scale) : undefined}
          perServing={known && cost.per_serving ? showCost(cost.per_serving, settings) : undefined}
          issues={issues}
        />
        {cost.optional && (
          <p className="text-muted">
            Optional ingredients add <Quantity {...showCost(cost.optional, settings, scale)} />
          </p>
        )}
        {known && !cost.per_serving && (
          <p className="text-muted">Set servings to see cost per serving</p>
        )}
        <div className="print:hidden">
          <StorePicker />
        </div>
      </div>
    </Panel>
  );
}
