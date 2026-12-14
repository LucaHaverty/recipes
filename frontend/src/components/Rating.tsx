import { Star } from "lucide-react";

type Props = {
  value: number | null;
  /** Leave out to only show it. */
  onChange?: ((value: number | null) => void) | undefined;
};

/** Five stars. Pressing the current rating clears it. */
export function Rating({ value, onChange }: Props) {
  const star = (stars: number) => (
    <Star
      aria-hidden
      className={stars <= (value ?? 0) ? "size-5 fill-current text-ink" : "size-5"}
    />
  );
  if (!onChange) {
    return (
      <div role="img" aria-label={`Rated ${value ?? 0} of 5`} className="flex gap-1 text-muted">
        {[1, 2, 3, 4, 5].map((stars) => (
          <span key={stars}>{star(stars)}</span>
        ))}
      </div>
    );
  }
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
          {star(stars)}
        </button>
      ))}
    </div>
  );
}
