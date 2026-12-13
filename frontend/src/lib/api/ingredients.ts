import { useQuery } from "@tanstack/react-query";
import { useChange } from "./change";
import { api } from "./client";
import type { Ingredient } from "./types/Ingredient";
import type { IngredientInput } from "./types/IngredientInput";
import type { PriceInput } from "./types/PriceInput";

export const useIngredients = () =>
  useQuery({ queryKey: ["ingredients"], queryFn: () => api<Ingredient[]>("/ingredients") });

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

export const useSetPrice = () =>
  useChange(({ id, price }: { id: number; price: PriceInput }) =>
    api<Ingredient>(`/ingredients/${id}/price`, { method: "PUT", body: price }),
  );

export const useVerifyIngredient = () =>
  useChange(({ id, verified }: { id: number; verified: boolean }) =>
    api<Ingredient>(`/ingredients/${id}/${verified ? "verify" : "unverify"}`, { method: "POST" }),
  );

/** Everything that used `id` uses `into` from then on. */
export const useMergeIngredient = () =>
  useChange(({ id, into }: { id: number; into: number }) =>
    api<Ingredient>(`/ingredients/${id}/merge/${into}`, { method: "POST" }),
  );

export const useDeleteIngredient = () =>
  useChange((id: number) => api(`/ingredients/${id}`, { method: "DELETE" }));
