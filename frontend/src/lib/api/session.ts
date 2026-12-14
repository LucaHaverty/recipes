import { useQuery } from "@tanstack/react-query";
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

export const useLogIn = () =>
  useChange((password: string) => api("/session", { method: "POST", body: { password } }));

export const useLogOut = () => useChange(() => api("/session", { method: "DELETE" }));
