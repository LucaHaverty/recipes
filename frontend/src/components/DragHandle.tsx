import { GripVertical } from "lucide-react";
import { useEffect, useRef } from "react";

export type DragProps = {
  index: number;
  count: number;
  onMove: (from: number, to: number) => void;
};

/**
 * Drag, or focus and use the arrow keys, to move a row. The row must be a direct child of its list,
 * and every child of that list must be a row.
 */
export function DragHandle({ label, index, count, onMove }: DragProps & { label: string }) {
  const button = useRef<HTMLButtonElement>(null);
  const latest = useRef({ index, onMove });
  useEffect(() => {
    latest.current = { index, onMove };
  });

  const drag = () => {
    const row = button.current?.closest("li");
    const list = row?.parentElement;
    if (!row || !list) return;
    row.dataset.dragging = "";
    const move = (e: PointerEvent) => {
      const from = latest.current.index;
      // The last row whose middle is above the pointer, or the first one below it.
      const middles = [...list.children].map((child) => {
        const box = child.getBoundingClientRect();
        return box.top + box.height / 2;
      });
      let to = from;
      while (to > 0 && e.clientY < (middles[to - 1] ?? 0)) to--;
      while (to < middles.length - 1 && e.clientY > (middles[to + 1] ?? Infinity)) to++;
      if (to !== from) latest.current.onMove(from, to);
      const edge = 80;
      if (e.clientY < edge) window.scrollBy(0, -12);
      if (e.clientY > window.innerHeight - edge) window.scrollBy(0, 12);
    };
    const end = () => {
      delete row.dataset.dragging;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  return (
    <button
      ref={button}
      type="button"
      aria-label={`Move ${label}`}
      title="Drag, or use the arrow keys"
      className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center text-muted"
      onPointerDown={drag}
      onKeyDown={(e) => {
        const to = index + (e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0);
        if (to === index || to < 0 || to >= count) return;
        e.preventDefault();
        onMove(index, to);
      }}
    >
      <GripVertical aria-hidden className="size-5" />
    </button>
  );
}
