import { X } from "lucide-react";
import { useState } from "react";
import { Combobox } from "@/components/ui/Combobox";

type Props = { value: string[]; all: readonly string[]; onChange: (tags: string[]) => void };

export function TagsEditor({ value, all, onChange }: Props) {
  const [typed, setTyped] = useState("");
  const wanted = typed.trim().toLowerCase();
  const add = (text: string) => {
    const tags = text
      .toLowerCase()
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    if (tags.length > 0) onChange([...new Set([...value, ...tags])]);
    setTyped("");
  };
  const suggestions = wanted
    ? all.filter((tag) => tag.includes(wanted) && !value.includes(tag)).slice(0, 6)
    : [];
  return (
    <div
      className="flex flex-col gap-2"
      onBlur={(e) => {
        // A tag typed without pressing Enter still counts.
        if (!e.currentTarget.contains(e.relatedTarget)) add(typed);
      }}
    >
      <Combobox
        label="Tags"
        placeholder="Add a tag"
        value={typed}
        onChange={(text) => {
          if (text.endsWith(",")) add(text);
          else setTyped(text);
        }}
        suggestions={suggestions.map((tag) => ({ key: tag, label: tag }))}
        onPick={(tag) => {
          add(tag.key);
        }}
        onEnter={() => {
          add(typed);
        }}
      />
      {value.length > 0 && (
        <ul aria-label="Tags on this recipe" className="flex flex-wrap gap-2">
          {value.map((tag) => (
            <li key={tag}>
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                className="flex min-h-11 items-center gap-1.5 rounded-full border border-edge pr-3 pl-4 hover:bg-control-hover"
                onClick={() => {
                  onChange(value.filter((t) => t !== tag));
                }}
              >
                {tag}
                <X aria-hidden className="size-4 text-muted" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
