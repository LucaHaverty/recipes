import { useState } from "react";
import { ErrorText } from "@/components/ErrorText";
import { Button } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Field } from "@/components/ui/Field";

type Props = {
  label: string;
  /** What it is called now. Leave out for a box that adds something new. */
  name?: string;
  placeholder: string;
  action: string;
  busy: boolean;
  error: Error | null;
  onSave: (name: string) => Promise<unknown>;
  /** Shown instead of the delete button, such as "In use". */
  note?: string | undefined;
  remove?: { confirm: string; onConfirm: () => void };
};

/** One name in a list that can be changed, added or deleted. Render inside a `<ul>`. */
export function NameForm(props: Props) {
  const { label, name = "", placeholder, action, busy, error, onSave, note, remove } = props;
  const [typed, setTyped] = useState(name);
  return (
    <li className="border-t border-line p-4 first:border-t-0">
      <form
        className="flex flex-wrap gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(typed).then(
            () => {
              if (props.name === undefined) setTyped("");
            },
            () => {
              // `error` already says why.
            },
          );
        }}
      >
        <div className="min-w-40 flex-1">
          <Field
            label={label}
            hideLabel
            placeholder={placeholder}
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
            }}
          />
        </div>
        {typed.trim() !== name && (
          <Button type="submit" busy={busy}>
            {action}
          </Button>
        )}
        {note !== undefined && <p className="flex items-center text-muted">{note}</p>}
        {remove && (
          <ConfirmButton confirm={remove.confirm} disabled={busy} onConfirm={remove.onConfirm}>
            Delete
          </ConfirmButton>
        )}
      </form>
      <ErrorText error={error} />
    </li>
  );
}
