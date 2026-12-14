import { X } from "lucide-react";
import type { ReactNode } from "react";

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-sm text-accent">
      {children}
    </span>
  );
}

/** Something picked, which a press takes away again. `what` is said before it: "Remove tag". */
export function Picked({
  what,
  children,
  onRemove,
}: {
  what: string;
  children: string;
  onRemove: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`${what} ${children}`}
      className="flex min-h-11 items-center gap-1.5 rounded-full border border-edge pr-3 pl-4 text-left hover:bg-control-hover"
      onClick={onRemove}
    >
      {children}
      <X aria-hidden className="size-4 shrink-0 text-muted" />
    </button>
  );
}

type ToggleProps = {
  state: "off" | "on" | "not";
  count: number;
  onClick: () => void;
  children: string;
};

/** A tag used as a filter: off, included, or left out. */
export function TagToggle({ state, count, onClick, children }: ToggleProps) {
  const looks = {
    off: "border-edge hover:bg-control-hover",
    on: "border-inverse bg-inverse text-on-inverse",
    not: "border-edge text-muted",
  };
  return (
    <button
      type="button"
      aria-pressed={state !== "off"}
      onClick={onClick}
      className={`flex min-h-11 items-center gap-2 rounded-full border px-4 ${looks[state]}`}
    >
      <span>
        {state === "not" && "Not "}
        <span className={state === "not" ? "line-through" : ""}>{children}</span>
      </span>
      <span className="text-sm tabular-nums">{count}</span>
    </button>
  );
}
