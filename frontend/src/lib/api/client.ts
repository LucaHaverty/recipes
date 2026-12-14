import type { ErrorBody } from "./types/ErrorBody";

/** The server asks for a password and this browser has not given it, or not lately. */
export class LoggedOutError extends Error {}

type Options = { method?: "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown };

/** Calls `/api{path}` and returns its JSON. Throws with the server's message on failure. */
export function api<T = undefined>(path: string, { method, body }: Options = {}): Promise<T> {
  const init: RequestInit = {};
  if (method) init.method = method;
  if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers = { "Content-Type": "application/json" };
  }
  return send<T>(path, init);
}

/** Posts a file as it is. */
export const upload = <T>(path: string, file: File) =>
  send<T>(path, { method: "POST", body: file });

async function send<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, init).catch(() => {
    throw new Error("Could not reach the server. Check your connection and try again.");
  });
  if (!res.ok) {
    const error = (await res.json().catch(() => null)) as ErrorBody | null;
    const message = error?.message ?? `The server answered with an error (${res.status}).`;
    throw res.status === 401 ? new LoggedOutError(message) : new Error(message);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}
