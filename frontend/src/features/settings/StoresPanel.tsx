import { useState } from "react";
import { ErrorText } from "@/components/ErrorText";
import { Button } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Field } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import {
  storeName,
  useDeleteStore,
  useSaveStore,
  useSettings,
  useStores,
} from "@/lib/api/settings";
import type { Store } from "@/lib/api/types/Store";

/** A name box that saves itself: one per store, plus an empty one to add a store. */
function StoreForm({ store, inUse }: { store?: Store; inUse: boolean }) {
  const [name, setName] = useState(store?.name ?? "");
  const save = useSaveStore();
  const remove = useDeleteStore();
  const changed = name.trim() !== (store?.name ?? "");
  return (
    <li className="border-t border-line p-4 first:border-t-0">
      <form
        className="flex flex-wrap gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (store) save.mutate({ id: store.id, name });
          else {
            save.mutate(
              { name },
              {
                onSuccess: () => {
                  setName("");
                },
              },
            );
          }
        }}
      >
        <div className="min-w-40 flex-1">
          <Field
            label={store ? `Rename ${storeName(store)}` : "New store"}
            hideLabel
            placeholder={store ? "Unnamed store" : "Add a store"}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
            }}
          />
        </div>
        {changed && (
          <Button type="submit" busy={save.isPending}>
            {store ? "Rename" : "Add store"}
          </Button>
        )}
        {store && inUse && <p className="flex items-center text-muted">In use</p>}
        {store && !inUse && (
          <ConfirmButton
            confirm="Delete it and its prices"
            disabled={remove.isPending}
            onConfirm={() => {
              remove.mutate(store.id);
            }}
          >
            Delete
          </ConfirmButton>
        )}
      </form>
      <ErrorText error={save.error ?? remove.error} />
    </li>
  );
}

export function StoresPanel() {
  const { data: settings } = useSettings();
  const { data: stores = [] } = useStores();
  return (
    <Panel title="Stores">
      <ul>
        {stores.map((store) => (
          <StoreForm key={store.id} store={store} inUse={store.id === settings?.store_id} />
        ))}
        <StoreForm inUse={false} />
      </ul>
    </Panel>
  );
}
