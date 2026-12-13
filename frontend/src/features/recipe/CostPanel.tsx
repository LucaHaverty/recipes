import { Link } from "react-router";
import { CostSummary } from "@/components/CostSummary";
import { StorePicker } from "@/components/StorePicker";
import { Panel } from "@/components/ui/Panel";
import { useSettings } from "@/lib/api/settings";
import type { Issue } from "@/lib/api/types/Issue";
import type { RecipeDetail } from "@/lib/api/types/RecipeDetail";
import { costText, hasCost } from "@/lib/recipe";

/** Where an issue can be fixed. */
const fixLink = ({ ingredient_id: ingredient, recipe_id: recipe }: Issue) =>
  ingredient !== null
    ? `/ingredients?edit=${ingredient}`
    : recipe !== null
      ? `/recipes/${recipe}/edit`
      : undefined;

/** Per serving stays the same at any scale, as more servings are made. */
export function CostPanel({ recipe, scale }: { recipe: RecipeDetail; scale: number }) {
  const { data: settings } = useSettings();
  const { cost } = recipe;
  const known = hasCost(cost);
  const issues = cost.issues.map((issue) => {
    const to = fixLink(issue) ?? `/recipes/${recipe.id}/edit`;
    return {
      tone: issue.tone,
      text: (
        <Link to={to} className="underline underline-offset-4">
          {issue.message}
        </Link>
      ),
    };
  });
  return (
    <Panel title="Cost">
      <div className="flex flex-col gap-3 p-4">
        <CostSummary
          total={known ? costText(cost.total, settings, scale) : undefined}
          perServing={known && cost.per_serving ? costText(cost.per_serving, settings) : undefined}
          issues={issues}
        />
        {cost.optional && (
          <p className="text-muted">
            Optional ingredients add {costText(cost.optional, settings, scale)}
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
