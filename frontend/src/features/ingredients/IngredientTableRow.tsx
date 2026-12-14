import { Pencil } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ErrorText } from "@/components/ErrorText";
import { Button } from "@/components/ui/Button";
import { Flag } from "@/components/ui/Flag";
import { Tag } from "@/components/ui/Tag";
import { useVerifyIngredient } from "@/lib/api/ingredients";
import { useViewer } from "@/lib/api/session";
import type { Ingredient } from "@/lib/api/types/Ingredient";
import { formatMoney, formatNumber } from "@/lib/number";
import { cupWeight } from "./draft";

function priceText(ingredient: Ingredient) {
  const { price, price_per_amount: amount, price_per_unit: unit } = ingredient;
  if (ingredient.unavailable) return "Unavailable";
  if (price === null) return "No price";
  if (unit === null) return `${formatMoney(price)}, no unit`;
  if (unit === "each" && (amount ?? 1) === 1) return `${formatMoney(price)} each`;
  return `${formatMoney(price)} for ${formatNumber(amount ?? 1)} ${unit === "each" ? "items" : unit}`;
}
const grams = (value: number | null) => (value === null ? "–" : `${formatNumber(value, 1)} g`);

/** Columns that only fit on desktop. On phones the essentials sit under the name. */
const Wide = ({ children }: { children: ReactNode }) => (
  <td className="hidden p-3 text-muted tabular-nums lg:table-cell">{children}</td>
);

/** Links to the recipes that use it. */
function UsedIn({ ingredient: { id, used_in: count } }: { ingredient: Ingredient }) {
  if (count === 0) return null;
  return (
    <Link to={`/?uses=${id}`} className="text-accent hover:underline">
      {count === 1 ? "1 recipe" : `${count} recipes`}
    </Link>
  );
}

type Props = { ingredient: Ingredient; onEdit: (() => void) | undefined };

export function IngredientTableRow({ ingredient, onEdit }: Props) {
  const verify = useVerifyIngredient();
  const { admin } = useViewer();
  const name = ingredient.name ?? "Unnamed ingredient";
  const density = ingredient.density_g_per_ml;
  return (
    <tr className="border-t border-line">
      <th scope="row" className="w-full py-3 pl-4 text-left font-medium lg:w-auto">
        {name}
        {ingredient.staple && (
          <span className="ml-2 font-normal">
            <Tag>staple</Tag>
          </span>
        )}
        <p className="font-normal text-muted lg:hidden">
          {[ingredient.category, priceText(ingredient)].filter(Boolean).join(", ")}
        </p>
        <p className="font-normal lg:hidden">
          <UsedIn ingredient={ingredient} />
        </p>
        {!ingredient.verified && (
          <span className="block font-normal">
            <Flag tone="unverified">Unverified</Flag>
          </span>
        )}
        <ErrorText error={verify.error} />
      </th>
      <Wide>{ingredient.category ?? "–"}</Wide>
      <Wide>{priceText(ingredient)}</Wide>
      <Wide>{grams(density === null ? null : cupWeight(density))}</Wide>
      <Wide>{grams(ingredient.each_weight_g)}</Wide>
      <Wide>
        <UsedIn ingredient={ingredient} />
      </Wide>
      <td className="py-1 pr-0.5">
        <div className="flex items-center justify-end gap-1">
          {admin && !ingredient.verified && (
            <Button
              aria-label={`Verify ${name}`}
              busy={verify.isPending}
              onClick={() => {
                verify.mutate({ id: ingredient.id, verified: true });
              }}
            >
              Verify
            </Button>
          )}
          {onEdit && (
            <Button variant="ghost" size="icon" aria-label={`Edit ${name}`} onClick={onEdit}>
              <Pencil aria-hidden className="size-4" />
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}
