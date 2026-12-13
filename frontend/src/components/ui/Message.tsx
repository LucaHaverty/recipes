import type { ReactNode } from "react";

type Props = { title: string; children?: ReactNode; action?: ReactNode; tone?: "empty" | "error" };

/** Stands in for content that is empty or failed to load. Always offer the next step in `action`. */
export function Message({ title, children, action, tone = "empty" }: Props) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className="flex flex-col items-start gap-3 p-4"
    >
      <div>
        <p className={tone === "error" ? "font-semibold text-danger" : "font-semibold"}>{title}</p>
        {children !== undefined && <p className="text-muted">{children}</p>}
      </div>
      {action}
    </div>
  );
}
