import { useState } from "react";
import { ErrorText } from "@/components/ErrorText";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { useImportRecipe } from "@/lib/api/import";
import { type Draft, fromImport } from "./draft";

/** Fills in the editor from another site, to check before saving. */
export function ImportPanel({ onImport }: { onImport: (draft: Draft) => void }) {
  const [url, setUrl] = useState("");
  const read = useImportRecipe();
  return (
    <Panel title="Import from a link">
      <form
        className="flex flex-col gap-2 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          const typed = url.trim();
          if (!typed) return;
          const address = /^https?:\/\//i.test(typed) ? typed : `https://${typed}`;
          read.mutate(address, {
            onSuccess: (recipe) => {
              onImport(fromImport(recipe, address));
            },
          });
        }}
      >
        <div className="grid grid-cols-[1fr_auto] items-end gap-2">
          <Field
            label="Recipe link"
            inputMode="url"
            autoCapitalize="none"
            autoComplete="off"
            placeholder="https://"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
            }}
          />
          <Button type="submit" busy={read.isPending}>
            Import
          </Button>
        </div>
        <p className="text-sm text-muted">You can check everything before saving.</p>
        <ErrorText error={read.error} />
      </form>
    </Panel>
  );
}
