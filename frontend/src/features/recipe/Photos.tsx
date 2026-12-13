import { photoUrl } from "@/lib/api/recipes";
import type { Image } from "@/lib/api/types/Image";

/** The cover, then the rest in a row that scrolls sideways. */
export function Photos({ images, title }: { images: readonly Image[]; title: string }) {
  if (images.length === 0) return null;
  return (
    <div
      role="region"
      aria-label="Photos"
      tabIndex={0}
      className="flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-md"
    >
      {images.map((image, i) => (
        <figure key={image.id} className="w-full shrink-0 snap-center">
          <img
            src={photoUrl(image.full)}
            alt={image.caption ?? (i === 0 ? title : `${title}, photo ${i + 1}`)}
            loading={i === 0 ? "eager" : "lazy"}
            className="aspect-3/2 w-full rounded-md bg-raised object-cover"
          />
          {image.caption !== null && (
            <figcaption className="pt-1 text-sm text-muted">{image.caption}</figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}
