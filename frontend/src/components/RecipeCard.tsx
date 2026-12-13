import { Heart, ImageOff } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Flag } from "@/components/ui/Flag";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tag } from "@/components/ui/Tag";

type Props = {
  to: string;
  title: string;
  image?: { small: string | undefined; full: string | undefined } | undefined;
  time?: string | undefined;
  /** Such as "$1.62 per serving". */
  cost?: string | undefined;
  /** Turns the cost into a red lower bound. */
  costIncomplete?: boolean;
  favorite?: boolean;
  tags?: readonly string[];
};

function Frame({ photo, children }: { photo: ReactNode; children: ReactNode }) {
  return (
    <article className="relative flex min-w-0 flex-col overflow-hidden rounded-md border border-line bg-surface transition-colors focus-within:border-accent hover:border-edge">
      <div className="aspect-3/2 bg-raised">{photo}</div>
      <div className="flex flex-col gap-1 p-4">{children}</div>
    </article>
  );
}

export function RecipeCard(props: Props) {
  const { to, title, image, time, cost, costIncomplete = false, favorite, tags = [] } = props;
  const photo =
    image === undefined ? (
      <div className="flex size-full items-center justify-center text-muted">
        <ImageOff aria-hidden className="size-6" />
      </div>
    ) : (
      <img
        src={image.small}
        srcSet={`${image.small ?? ""} 640w, ${image.full ?? ""} 1600w`}
        sizes="(min-width: 64rem) 25vw, 50vw"
        alt=""
        loading="lazy"
        className="size-full object-cover"
      />
    );
  return (
    <Frame photo={photo}>
      <h2 className="text-lg font-semibold">
        {/* The link covers the whole card. */}
        <Link to={to} className="after:absolute after:inset-0">
          {title}
        </Link>
        {favorite === true && (
          <Heart aria-label="Favorite" className="ml-1.5 inline size-4 fill-current" />
        )}
      </h2>
      {time !== undefined && <p className="text-muted">{time}</p>}
      {cost !== undefined &&
        (costIncomplete ? (
          <Flag tone="missing">{cost.replace(/( |$)/, "+$1")}, incomplete</Flag>
        ) : (
          <p className="text-muted">{cost}</p>
        ))}
      {tags.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
        </div>
      )}
    </Frame>
  );
}

export function RecipeCardSkeleton() {
  return (
    <Frame photo={null}>
      <Skeleton width="half" />
      <Skeleton width="third" />
    </Frame>
  );
}
