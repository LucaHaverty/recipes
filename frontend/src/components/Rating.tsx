import { Star } from "lucide-react";

type Props = { value: number | null; onChange: (value: number | null) => void };

/** Five stars. Pressing the current rating clears it. */
export function Rating({ value, onChange }: Props) {
  return (
    <div role="group" aria-label="Rating" className="-ml-3 flex">
      {[1, 2, 3, 4, 5].map((stars) => (
        <button
          key={stars}
          type="button"
          aria-label={`${stars} of 5`}
          aria-pressed={stars === value}
          className="flex size-11 items-center justify-center text-muted hover:text-ink"
          onClick={() => {
            onChange(stars === value ? null : stars);
          }}
        >
          <Star
            aria-hidden
            className={stars <= (value ?? 0) ? "size-5 fill-current text-ink" : "size-5"}
          />
        </button>
      ))}
    </div>
  );
}
