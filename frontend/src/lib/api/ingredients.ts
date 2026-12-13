import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { Ingredient } from "./types/Ingredient";
import type { IngredientInput } from "./types/IngredientInput";

const key = ["ingredients"];

export function useIngredients() {
  return useQuery({ queryKey: key, queryFn: () => api<Ingredient[]>("/ingredients") });
}

/** Runs a change, then waits for the refreshed list so the screen never shows old data. */
function useChange<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
}

type Save = { id: number | undefined; input: IngredientInput; verify?: boolean };

/** Creates when there is no `id`. */
export const useSaveIngredient = () =>
  useChange(({ id, input, verify = false }: Save) =>
    id === undefined
      ? api<Ingredient>("/ingredients", { method: "POST", body: input })
      : api<Ingredient>(`/ingredients/${id}?verify=${String(verify)}`, {
          method: "PUT",
          body: input,
        }),
  );

export const useVerifyIngredient = () =>
  useChange((id: number) => api<Ingredient>(`/ingredients/${id}/verify`, { method: "POST" }));

export const useDeleteIngredient = () =>
  useChange((id: number) => api(`/ingredients/${id}`, { method: "DELETE" }));
