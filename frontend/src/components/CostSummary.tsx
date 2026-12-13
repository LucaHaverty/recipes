import type { ReactNode } from "react";
import { Flag, type FlagTone } from "@/components/ui/Flag";

type Props = {
  total: string;
  perServing?: string;
  /** Any `missing` issue makes the total a lower bound, shown in red with a "+". */
  issues?: readonly { tone: FlagTone; text: ReactNode }[];
};

export function CostSummary({ total, perServing, issues = [] }: Props) {
  const incomplete = issues.some((issue) => issue.tone === "missing");
  const plus = incomplete ? "+" : "";
  return (
    <div className="flex flex-col gap-1">
      <p className={incomplete ? "font-semibold text-danger" : "font-semibold"}>
        {total}
        {plus}
        {incomplete && " (incomplete)"}
      </p>
      {perServing !== undefined && (
        <p className="text-muted">
          {perServing}
          {plus} per serving
        </p>
      )}
      {issues.map((issue, i) => (
        <Flag key={i} tone={issue.tone}>
          {issue.text}
        </Flag>
      ))}
    </div>
  );
}
