import type { ReactNode } from "react";
import { Link } from "react-router";
import { Quantity, type QuantityText } from "@/components/Quantity";
import { Flag, type FlagTone } from "@/components/ui/Flag";
import { Skeleton } from "@/components/ui/Skeleton";

const row =
  "grid min-h-12 grid-cols-[calc(var(--spacing)*21)_1fr_auto] gap-x-3 border-t border-line px-4 py-3 first:border-t-0";

type Props = {
  name: string;
  quantity?: QuantityText | undefined;
  /** Links the name, for sub-recipes. */
  to?: string | undefined;
  prep?: string | undefined;
  cost?: ReactNode;
  flag?: { tone: FlagTone; text: string } | undefined;
  /** Below the line, at full width. */
  children?: ReactNode;
};

/** One line of a recipe. Render inside a `<ul>`. */
export function IngredientRow({ name, quantity, to, prep, cost, flag, children }: Props) {
  return (
    <li className={row}>
      <span className="font-semibold tabular-nums">{quantity && <Quantity {...quantity} />}</span>
      <span className="min-w-0 wrap-anywhere">
        {to === undefined ? (
          name
        ) : (
          <Link to={to} className="text-accent hover:underline">
            {name}
          </Link>
        )}
        {prep !== undefined && <span className="text-muted"> {prep}</span>}
      </span>
      {cost !== undefined && <span className="text-muted tabular-nums">{cost}</span>}
      {flag && (
        <div className="col-span-2 col-start-2">
          <Flag tone={flag.tone}>{flag.text}</Flag>
        </div>
      )}
      {children !== undefined && <div className="col-span-full">{children}</div>}
    </li>
  );
}

export function IngredientRowSkeleton() {
  return (
    <li className={row}>
      <Skeleton />
      <Skeleton width="half" />
    </li>
  );
}
