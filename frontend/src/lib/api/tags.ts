import { useQuery } from "@tanstack/react-query";
import { useChange } from "./change";
import { api } from "./client";
import type { TagCount } from "./types/TagCount";

export const useTags = () =>
  useQuery({ queryKey: ["tags"], queryFn: () => api<TagCount[]>("/tags") });

/** Renaming to a tag that exists merges the two. */
export const useRenameTag = () =>
  useChange(({ id, name }: { id: number; name: string }) =>
    api(`/tags/${id}`, { method: "PUT", body: { name } }),
  );

export const useDeleteTag = () =>
  useChange((id: number) => api(`/tags/${id}`, { method: "DELETE" }));
