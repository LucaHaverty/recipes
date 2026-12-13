import { useId, useState } from "react";
import { ErrorText } from "@/components/ErrorText";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { photoUrl, useUploadPhoto } from "@/lib/api/recipes";
import type { Image } from "@/lib/api/types/Image";
import { moved, replaced } from "@/lib/list";
import type { Draft } from "./draft";
import type { Change } from "./useDraft";

function Photo({ image, index, change }: { image: Image; index: number; change: Change }) {
  return (
    <li className="grid grid-cols-[calc(var(--spacing)*24)_1fr] gap-3">
      <img
        src={photoUrl(image.thumb)}
        alt=""
        className="aspect-square w-full rounded-sm object-cover"
      />
      <div className="flex min-w-0 flex-col gap-1">
        <Field
          label={`Caption of photo ${index + 1}`}
          hideLabel
          placeholder="Caption"
          value={image.caption ?? ""}
          onChange={(e) => {
            const caption = e.target.value;
            change(
              (d) => ({ ...d, images: replaced(d.images, index, { ...image, caption }) }),
              `caption-${image.id}`,
            );
          }}
        />
        <div className="-ml-4 flex flex-wrap items-center">
          {index === 0 ? (
            <p className="px-4 text-sm text-muted">Cover</p>
          ) : (
            <Button
              variant="ghost"
              onClick={() => {
                change((d) => ({ ...d, images: moved(d.images, index, 0) }));
              }}
            >
              Make cover
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={() => {
              change((d) => ({ ...d, images: replaced(d.images, index, undefined) }));
            }}
          >
            Remove
          </Button>
        </div>
      </div>
    </li>
  );
}

/** Photos upload right away but only join the recipe when it is saved. */
export function PhotosEditor({ draft: { images }, change }: { draft: Draft; change: Change }) {
  const upload = useUploadPhoto();
  const [dropping, setDropping] = useState(false);
  const id = useId();
  const add = async (files: Iterable<File>) => {
    for (const file of files) {
      const image = await upload.mutateAsync(file).catch(() => undefined);
      if (!image) return;
      change((d) => ({ ...d, images: [...d.images, image] }));
    }
  };
  return (
    <Panel title="Photos">
      <div
        className="flex flex-col gap-3 p-4 data-dropping:bg-accent-soft"
        data-dropping={dropping ? "" : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setDropping(true);
        }}
        onDragLeave={() => {
          setDropping(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDropping(false);
          void add([...e.dataTransfer.files]);
        }}
      >
        {images.length > 0 && (
          <ul className="flex flex-col gap-3">
            {images.map((image, index) => (
              <Photo key={image.id} image={image} index={index} change={change} />
            ))}
          </ul>
        )}
        <label
          htmlFor={id}
          className="flex h-11 cursor-pointer items-center justify-center rounded-sm border border-edge bg-control px-4 font-medium focus-within:outline-2 focus-within:outline-accent hover:bg-control-hover"
        >
          {upload.isPending ? "Uploading…" : "Add photos"}
          <input
            id={id}
            type="file"
            multiple
            // Naming the types makes iPhones convert their own format to JPEG.
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={upload.isPending}
            onChange={(e) => {
              void add([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
        </label>
        <ErrorText error={upload.error} />
      </div>
    </Panel>
  );
}
