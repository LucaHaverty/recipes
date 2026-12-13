/** A placeholder line or block. Size it with the parent: it fills the width and takes a line's height. */
export function Skeleton({ width = "full" }: { width?: "full" | "half" | "third" }) {
  const widths = { full: "w-full", half: "w-1/2", third: "w-1/3" };
  return (
    <span
      aria-hidden
      className={`my-1 block h-4 animate-pulse rounded-sm bg-control-hover ${widths[width]}`}
    />
  );
}
