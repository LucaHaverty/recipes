import { Panel } from "@/components/ui/Panel";
import { useDeleteTag, useRenameTag, useTags } from "@/lib/api/tags";
import type { TagCount } from "@/lib/api/types/TagCount";
import { NameForm } from "./NameForm";

function TagRow({ tag }: { tag: TagCount }) {
  const rename = useRenameTag();
  const remove = useDeleteTag();
  const name = tag.name ?? "";
  return (
    <NameForm
      label={`Rename ${name}`}
      name={name}
      placeholder="Tag"
      action="Rename"
      busy={rename.isPending || remove.isPending}
      error={rename.error ?? remove.error}
      onSave={(next) => rename.mutateAsync({ id: tag.id, name: next })}
      note={tag.used_in === 1 ? "1 recipe" : `${tag.used_in} recipes`}
      remove={{
        confirm: "Delete everywhere",
        onConfirm: () => {
          remove.mutate(tag.id);
        },
      }}
    />
  );
}

/** Tags are made in the recipe editor, so there is nothing to show until one has been. */
export function TagsPanel() {
  const { data: tags = [] } = useTags();
  if (tags.length === 0) return null;
  return (
    <Panel title="Tags">
      <p className="px-4 pt-4 text-muted">
        Give two tags the same name to merge them. Tags like cuisine:italian and cuisine:thai are
        grouped in the recipe filters.
      </p>
      <ul>
        {tags.map((tag) => (
          <TagRow key={`${tag.id}-${tag.name ?? ""}`} tag={tag} />
        ))}
      </ul>
    </Panel>
  );
}
