import { useQuery } from "@tanstack/react-query";
import { useChange } from "./change";
import { api } from "./client";
import type { Settings } from "./types/Settings";
import type { Store } from "./types/Store";
import type { StoreInput } from "./types/StoreInput";

export const useSettings = () =>
  useQuery({ queryKey: ["settings"], queryFn: () => api<Settings>("/settings") });

/** Send only what changes. */
export const useChangeSettings = () =>
  useChange((changes: Partial<Settings>) =>
    api<Settings>("/settings", { method: "PATCH", body: changes }),
  );

export const useStores = () =>
  useQuery({ queryKey: ["stores"], queryFn: () => api<Store[]>("/stores") });

export const storeName = (store: Store | undefined) => store?.name ?? "Unnamed store";

/** The name of the store whose prices are in use, for labels. */
export function useStoreName() {
  const id = useSettings().data?.store_id;
  const { data } = useStores();
  return data && id != null ? storeName(data.find((s) => s.id === id)) : "this store";
}

/** Creates when there is no `id`. */
export const useSaveStore = () =>
  useChange(({ id, name }: { id?: number; name: string }) =>
    api<Store>(id === undefined ? "/stores" : `/stores/${id}`, {
      method: id === undefined ? "POST" : "PUT",
      body: { name } satisfies StoreInput,
    }),
  );

export const useDeleteStore = () =>
  useChange((id: number) => api(`/stores/${id}`, { method: "DELETE" }));
