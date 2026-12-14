import { ToggleGroup } from "radix-ui";

type Props<T extends string> = {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Pick one of a few options, all visible. */
export function Segmented<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next as T);
      }}
      className="flex rounded-sm border border-edge bg-surface"
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          className="h-11 flex-1 border-l border-line px-3 whitespace-nowrap transition-colors first:rounded-l-sm first:border-l-0 last:rounded-r-sm hover:bg-control-hover data-[state=on]:bg-inverse data-[state=on]:font-semibold data-[state=on]:text-on-inverse"
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
