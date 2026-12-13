import { useMutation, useQuery } from "@tanstack/react-query";
import { useChange } from "./change";
import { api, upload } from "./client";
import type { Image } from "./types/Image";
import type { RecipeDetail } from "./types/RecipeDetail";
import type { RecipeInput } from "./types/RecipeInput";
import type { RecipeSummary } from "./types/RecipeSummary";

export const useRecipes = () =>
  useQuery({ queryKey: ["recipes"], queryFn: () => api<RecipeSummary[]>("/recipes") });

export const useRecipe = (id: number | undefined) =>
  useQuery({
    queryKey: ["recipes", id],
    queryFn: () => api<RecipeDetail>(`/recipes/${id ?? 0}`),
    enabled: id !== undefined,
    retry: false,
  });

/** Creates when there is no `id`. */
export const useSaveRecipe = () =>
  useChange(({ id, input }: { id: number | undefined; input: RecipeInput }) =>
    api<RecipeDetail>(id === undefined ? "/recipes" : `/recipes/${id}`, {
      method: id === undefined ? "POST" : "PUT",
      body: input,
    }),
  );

export const useDeleteRecipe = () =>
  useChange((id: number) => api(`/recipes/${id}`, { method: "DELETE" }));

export const useRateRecipe = () =>
  useChange(({ id, rating }: { id: number; rating: number | null }) =>
    api(`/recipes/${id}/rating`, { method: "PUT", body: { rating } }),
  );

export const useFavoriteRecipe = () =>
  useChange(({ id, favorite }: { id: number; favorite: boolean }) =>
    api(`/recipes/${id}/favorite`, { method: "PUT", body: { is_favorite: favorite } }),
  );

/** The photo belongs to nothing until a recipe is saved with its id. */
export const useUploadPhoto = () =>
  useMutation({ mutationFn: (file: File) => upload<Image>("/images", file) });

export const photoUrl = (file: string | null | undefined) =>
  file ? `/api/images/files/${file}` : undefined;
