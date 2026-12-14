import { useMutation, useQuery } from "@tanstack/react-query";
import { useChange } from "./change";
import { api } from "./client";
import type { Session } from "./types/Session";

export const sessionKey = ["session"];

export const useSession = () =>
  useQuery({
    queryKey: sessionKey,
    queryFn: () => api<Session>("/session"),
    retry: false,
    staleTime: Infinity,
  });

/** Who is using the app, and what they may change. The server checks it all again. */
export function useViewer() {
  const { data } = useSession();
  const account = data?.account ?? null;
  // An app without accounts lets everyone do everything.
  const admin = account?.admin ?? true;
  return {
    account,
    admin,
    /** For a recipe or ingredient. */
    canEdit: (made: { created_by: number | null } | undefined) =>
      admin || (made !== undefined && made.created_by === account?.id),
  };
}

type Credentials = { username: string; password: string; remember: boolean };

export const useLogIn = () =>
  useChange((sent: Credentials) => api("/session", { method: "POST", body: sent }));

/** Starts the page afresh, so nothing of this account is left for the next one. */
export const useLogOut = () =>
  useMutation({
    mutationFn: () => api("/session", { method: "DELETE" }),
    onSuccess: () => {
      window.location.reload();
    },
  });
