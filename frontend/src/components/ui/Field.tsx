import clsx from "clsx";
import { type ComponentProps, useId } from "react";

type Props = Omit<ComponentProps<"input">, "className"> & {
  label: string;
  hideLabel?: boolean;
  error?: string | undefined;
};

/** A labelled text input. Never required: an error explains a problem, it does not block saving. */
export function Field({ label, hideLabel = false, error, ...props }: Props) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "text-sm text-muted"}>
        {label}
      </label>
      <input
        {...props}
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error === undefined ? undefined : `${id}-error`}
        className={clsx(
          "h-11 w-full min-w-0 rounded-sm border bg-bg px-2.5 placeholder:text-muted disabled:opacity-50",
          error === undefined ? "border-edge" : "border-danger",
        )}
      />
      {error !== undefined && (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
