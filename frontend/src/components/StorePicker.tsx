import { ErrorText } from "@/components/ErrorText";
import { Select } from "@/components/ui/Field";
import { storeName, useChangeSettings, useSettings, useStores } from "@/lib/api/settings";
import { useViewer } from "@/lib/api/session";

/** Switches the store whose prices are used everywhere in the app. Admins only, others see it. */
export function StorePicker({ label = "Prices from" }: { label?: string }) {
  const { data: settings } = useSettings();
  const { data: stores = [] } = useStores();
  const change = useChangeSettings();
  const { admin } = useViewer();
  return (
    <div>
      <Select
        label={label}
        value={settings?.store_id ?? ""}
        disabled={!admin || change.isPending}
        onChange={(e) => {
          change.mutate({ store_id: Number(e.target.value) });
        }}
      >
        {settings?.store_id == null && <option value="">No store</option>}
        {stores.map((store) => (
          <option key={store.id} value={store.id}>
            {storeName(store)}
          </option>
        ))}
      </Select>
      <ErrorText error={change.error} />
    </div>
  );
}
