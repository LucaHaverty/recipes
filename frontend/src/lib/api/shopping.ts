import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useChange } from "./change";
import { api } from "./client";
import type { LeftOut } from "./types/LeftOut";
import type { ShoppingChoice } from "./types/ShoppingChoice";
import type { ShoppingInput } from "./types/ShoppingInput";
import type { ShoppingItem } from "./types/ShoppingItem";

const key = ["shopping"];

/** Checked often, so a list open on two phones stays the same. */
export const useShopping = () =>
  useQuery({
    queryKey: key,
    queryFn: () => api<ShoppingItem[]>("/shopping"),
    refetchInterval: 5000,
  });

/** Each item is one line of the list. */
export const useAddShopping = () =>
  useChange(async (items: ShoppingInput[]) => {
    for (const item of items) await api("/shopping", { method: "POST", body: item });
  });

type Shop = { id: number; scale: number };

/** Everything a recipe needs, to choose from before adding it. */
export const useShoppingChoices = ({ id, scale }: Shop, enabled: boolean) =>
  useQuery({
    queryKey: ["recipes", id, "shopping", scale],
    queryFn: () => api<ShoppingChoice[]>(`/shopping/recipes/${id}?scale=${scale}`),
    enabled,
  });

export const useShopRecipe = () =>
  useChange(({ id, scale, leave_out }: Shop & { leave_out: LeftOut[] }) =>
    api(`/shopping/recipes/${id}`, { method: "POST", body: { scale, leave_out } }),
  );

export const useRemoveShopping = () =>
  useChange((ids: number[]) => api("/shopping/remove", { method: "POST", body: { ids } }));

/** Shows the tick at once, and takes it back if the server cannot be reached. */
export function useCheckShopping() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: key,
    mutationFn: (change: { ids: number[]; checked: boolean }) =>
      api("/shopping/checked", { method: "PUT", body: change }),
    onMutate: ({ ids, checked }) => {
      void client.cancelQueries({ queryKey: key });
      const before = client.getQueryData<ShoppingItem[]>(key);
      client.setQueryData<ShoppingItem[]>(key, (items) =>
        items?.map((item) => (item.ids[0] === ids[0] ? { ...item, checked } : item)),
      );
      return before;
    },
    onError: (_error, _change, before) => {
      client.setQueryData(key, before);
    },
    onSettled: () => {
      // While another tick is on its way, the server would still answer without it.
      if (client.isMutating({ mutationKey: key }) > 1) return;
      return client.invalidateQueries({ queryKey: key });
    },
  });
}
