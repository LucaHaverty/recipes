import clsx from "clsx";
import { type ComponentProps, type ReactNode, useId } from "react";

type Shared = { label: string; hideLabel?: boolean; error?: string | undefined };
type ControlProps = {
  id: string;
  className: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

/** The label, box and error that every form control shares. */
function Labelled(props: Shared & { children: (control: ControlProps) => ReactNode }) {
  const { label, hideLabel = false, error, children } = props;
  const id = useId();
  const invalid = error !== undefined;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "text-sm text-muted"}>
        {label}
      </label>
      {children({
        id,
        "aria-invalid": invalid,
        "aria-describedby": invalid ? `${id}-error` : undefined,
        className: clsx(
          "min-h-11 w-full min-w-0 rounded-sm border bg-bg px-2.5 placeholder:text-muted disabled:opacity-50",
          invalid ? "border-danger" : "border-edge",
        ),
      })}
      {invalid && (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

type Props<T extends "input" | "select" | "textarea"> = Shared &
  Omit<ComponentProps<T>, "className">;

/** A labelled text input. Never required: an error explains a problem, it does not demand data. */
export function Field({ label, hideLabel, error, ...props }: Props<"input">) {
  return (
    <Labelled label={label} hideLabel={hideLabel ?? false} error={error}>
      {(control) => <input {...props} {...control} />}
    </Labelled>
  );
}

/** A labelled native select. Pass `<option>`s as children. */
export function Select({ label, hideLabel, error, ...props }: Props<"select">) {
  return (
    <Labelled label={label} hideLabel={hideLabel ?? false} error={error}>
      {(control) => <select {...props} {...control} />}
    </Labelled>
  );
}

/** A labelled text box that grows with its content. */
export function TextArea({ label, hideLabel, error, ...props }: Props<"textarea">) {
  return (
    <Labelled label={label} hideLabel={hideLabel ?? false} error={error}>
      {({ className, ...control }) => (
        <textarea {...props} {...control} className={`${className} field-sizing-content py-2`} />
      )}
    </Labelled>
  );
}
