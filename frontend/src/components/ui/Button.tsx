import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { Link } from "react-router";

const button = cva(
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-sm border font-medium transition-colors disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "border-edge bg-control hover:bg-control-hover",
        primary: "border-primary bg-primary text-on-primary hover:bg-primary-hover",
        ghost: "border-transparent text-muted hover:bg-control-hover hover:text-ink",
      },
      size: { md: "px-4", icon: "w-11" },
    },
    defaultVariants: { variant: "default", size: "md" },
  },
);

type Props = ComponentProps<"button"> & VariantProps<typeof button> & { busy?: boolean };

/** Icon-only buttons (`size="icon"`) need an `aria-label`. `busy` blocks clicks and keeps the width. */
export function Button({ variant, size, busy = false, disabled, children, ...props }: Props) {
  return (
    <button
      type="button"
      {...props}
      className={button({ variant, size })}
      disabled={disabled === true || busy}
      aria-busy={busy}
    >
      {busy && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
      {(!busy || size !== "icon") && children}
    </button>
  );
}

/** A link that looks like a button. For going somewhere, not for doing something. */
export function LinkButton({
  variant,
  size,
  ...props
}: ComponentProps<typeof Link> & VariantProps<typeof button>) {
  return <Link {...props} className={button({ variant, size })} />;
}
