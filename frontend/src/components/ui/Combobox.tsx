import { useId, useState } from "react";
import { Field } from "@/components/ui/Field";

export type Suggestion = { key: string; label: string; hint?: string };

type Props = {
  label: string;
  hideLabel?: boolean;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  /** Already filtered for `value`, best first. */
  suggestions: readonly Suggestion[];
  onPick: (suggestion: Suggestion) => void;
  /** Enter with nothing highlighted. */
  onEnter?: () => void;
};

/** A text box that offers matches. Anything else can still be typed. */
export function Combobox({ suggestions, onPick, onEnter, onChange, ...field }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const id = useId();
  const shown = open && suggestions.length > 0;
  const close = () => {
    setOpen(false);
    setActive(-1);
  };
  const pick = (suggestion: Suggestion) => {
    onPick(suggestion);
    close();
  };
  return (
    <div className="relative min-w-0">
      <Field
        {...field}
        role="combobox"
        autoComplete="off"
        aria-expanded={shown}
        aria-controls={shown ? id : undefined}
        aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onBlur={close}
        onKeyDown={(e) => {
          const highlighted = shown ? suggestions[active] : undefined;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            const step = e.key === "ArrowDown" ? 1 : -1;
            setActive(Math.min(suggestions.length - 1, Math.max(-1, active + step)));
          } else if (e.key === "Escape" && shown) {
            e.stopPropagation();
            close();
          } else if (e.key === "Enter" && highlighted) {
            e.preventDefault();
            pick(highlighted);
          } else if (e.key === "Enter" && onEnter) {
            e.preventDefault();
            onEnter();
            close();
          }
        }}
      />
      {shown && (
        <ul
          id={id}
          role="listbox"
          aria-label="Suggestions"
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-60 overflow-y-auto rounded-sm border border-edge bg-surface shadow-popover"
        >
          {suggestions.map((suggestion, i) => (
            <li
              key={suggestion.key}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 hover:bg-control-hover aria-selected:bg-control-hover"
              // Before the blur that would close the list.
              onMouseDown={(e) => {
                e.preventDefault();
              }}
              onClick={() => {
                pick(suggestion);
              }}
            >
              <span>{suggestion.label}</span>
              {suggestion.hint !== undefined && (
                <span className="text-sm text-muted">{suggestion.hint}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
