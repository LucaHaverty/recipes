import { ImageOff } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Flag } from "@/components/ui/Flag";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tag } from "@/components/ui/Tag";

type Props = {
  to: string;
  title: string;
  image?: string;
  time?: string;
  costPerServing?: string;
  costIncomplete?: boolean;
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
  const { to, title, image, time, costPerServing, costIncomplete = false, tags = [] } = props;
  const facts = [time, costPerServing && `${costPerServing} per serving`].filter(Boolean);
  const photo =
    image === undefined ? (
      <div className="flex size-full items-center justify-center text-muted">
        <ImageOff aria-hidden className="size-6" />
      </div>
    ) : (
      <img src={image} alt="" loading="lazy" className="size-full object-cover" />
    );
  return (
    <Frame photo={photo}>
      <h3 className="text-lg font-semibold">
        {/* The link covers the whole card. */}
        <Link to={to} className="after:absolute after:inset-0">
          {title}
        </Link>
      </h3>
      {facts.length > 0 && <p className="text-muted">{facts.join(", ")}</p>}
      {costIncomplete && <Flag tone="missing">Cost incomplete</Flag>}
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
