import { useSyncExternalStore } from "react";

/** A value kept in this browser and shared by every component that uses it. */
export function stored<T>(key: string, empty: T) {
  const listeners = new Set<() => void>();
  const read = (): T => {
    try {
      const text = localStorage.getItem(key);
      return text === null ? empty : (JSON.parse(text) as T);
    } catch {
      return empty;
    }
  };
  let value = read();
  const set = (next: T) => {
    value = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Full or blocked storage: it still works until the page closes.
    }
    for (const listener of listeners) listener();
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return { get: () => value, set, use: () => useSyncExternalStore(subscribe, () => value) };
}
