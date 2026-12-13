import { Panel } from "@/components/ui/Panel";
import {
  storeName,
  useDeleteStore,
  useSaveStore,
  useSettings,
  useStores,
} from "@/lib/api/settings";
import type { Store } from "@/lib/api/types/Store";
import { NameForm } from "./NameForm";

function StoreRow({ store, inUse }: { store: Store; inUse: boolean }) {
  const save = useSaveStore();
  const remove = useDeleteStore();
  return (
    <NameForm
      label={`Rename ${storeName(store)}`}
      name={store.name ?? ""}
      placeholder="Unnamed store"
      action="Rename"
      busy={save.isPending || remove.isPending}
      error={save.error ?? remove.error}
      onSave={(name) => save.mutateAsync({ id: store.id, name })}
      {...(inUse
        ? { note: "In use" }
        : {
            remove: {
              confirm: "Delete it and its prices",
              onConfirm: () => {
                remove.mutate(store.id);
              },
            },
          })}
    />
  );
}

export function StoresPanel() {
  const { data: settings } = useSettings();
  const { data: stores = [] } = useStores();
  const add = useSaveStore();
  return (
    <Panel title="Stores">
      <ul>
        {stores.map((store) => (
          <StoreRow key={store.id} store={store} inUse={store.id === settings?.store_id} />
        ))}
        <NameForm
          label="New store"
          placeholder="Add a store"
          action="Add store"
          busy={add.isPending}
          error={add.error}
          onSave={(name) => add.mutateAsync({ name })}
        />
      </ul>
    </Panel>
  );
}
