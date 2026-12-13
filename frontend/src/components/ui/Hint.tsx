import clsx from "clsx";
import { Popover } from "radix-ui";
import { type ReactNode, useId, useRef, useState } from "react";

type Props = { children: ReactNode; lines: readonly string[] };

/** Text with a tooltip: opens on hover, focus or tap. Tap outside or Escape closes it. */
export function Hint({ children, lines }: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Anchor asChild>
        <button
          ref={trigger}
          type="button"
          aria-describedby={id}
          className={clsx(
            "relative text-left font-[inherit] underline decoration-edge decoration-dotted underline-offset-4",
            // Widens the tap area to 44 px without changing the line height.
            "after:absolute after:-inset-x-1 after:-inset-y-2.5",
          )}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") setOpen(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setOpen(false);
          }}
          onFocus={(e) => {
            if (e.currentTarget.matches(":focus-visible")) setOpen(true);
          }}
          onBlur={() => {
            setOpen(false);
          }}
          onClick={(e) => {
            const touch = (e.nativeEvent as PointerEvent).pointerType === "touch";
            setOpen((was) => (touch ? !was : true));
          }}
        >
          {children}
        </button>
      </Popover.Anchor>
      <span id={id} hidden>
        {lines.join(". ")}
      </span>
      <Popover.Portal>
        <Popover.Content
          role="tooltip"
          side="top"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
          }}
          onInteractOutside={(e) => {
            // The trigger decides for itself whether a press closes it.
            if (trigger.current?.contains(e.target as Node)) e.preventDefault();
          }}
          className="z-10 rounded-sm bg-inverse px-3 py-2 text-sm text-on-inverse shadow-popover"
        >
          {lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
