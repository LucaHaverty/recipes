import { useMutation } from "@tanstack/react-query";
import { api } from "./client";
import type { ImportedRecipe } from "./types/ImportedRecipe";

/** Reads a recipe from another site. Nothing is saved. */
export const useImportRecipe = () =>
  useMutation({
    mutationFn: (url: string) => api<ImportedRecipe>("/import", { method: "POST", body: { url } }),
  });
