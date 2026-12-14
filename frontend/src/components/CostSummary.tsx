import type { ReactNode } from "react";
import { Quantity, type QuantityText } from "@/components/Quantity";
import { Flag, type FlagTone } from "@/components/ui/Flag";

type Issue = {
  tone: FlagTone;
  text: ReactNode;
  /** A button that fixes it on the spot. */
  action?: ReactNode;
};
type Props = {
  /** Leave out when nothing has a price yet. */
  total?: QuantityText | undefined;
  perServing?: QuantityText | undefined;
  /** Any `missing` issue makes the total a lower bound, shown in red with a "+". */
  issues?: readonly Issue[];
};

/** Longer lists start folded. */
const FOLD_OVER = 3;

export function CostSummary({ total, perServing, issues = [] }: Props) {
  const incomplete = issues.some((issue) => issue.tone === "missing");
  const plus = incomplete ? "+" : "";
  const flags = issues.map((issue, i) => (
    <div key={i} className="flex items-center justify-between gap-3">
      <Flag tone={issue.tone}>{issue.text}</Flag>
      {issue.action}
    </div>
  ));
  return (
    <div className="flex flex-col gap-1">
      {total === undefined ? (
        <p className="font-semibold">No cost yet</p>
      ) : (
        <p className={incomplete ? "font-semibold text-danger" : "font-semibold"}>
          <Quantity {...total} />
          {plus}
          {incomplete && " (incomplete)"}
        </p>
      )}
      {perServing !== undefined && (
        <p className="text-muted">
          <Quantity {...perServing} />
          {plus} per serving
        </p>
      )}
      {issues.length > FOLD_OVER ? (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center">
            <Flag tone={incomplete ? "missing" : "unverified"}>
              <span className="underline underline-offset-4">{issues.length} things to fix</span>
            </Flag>
          </summary>
          <div className="flex flex-col gap-2">{flags}</div>
        </details>
      ) : (
        flags
      )}
    </div>
  );
}
