import { useState } from "react";
import { useLocation } from "react-router";

/**
 * State that survives a reload and can be linked to. The router applies address changes when it has
 * time, which loses fast typing, so this updates at once and only copies itself to the address.
 */
export function useUrlState<T>(
  read: (params: URLSearchParams) => T,
  write: (value: T) => URLSearchParams,
) {
  const { key } = useLocation();
  const fromUrl = () => ({ key, value: read(new URLSearchParams(window.location.search)) });
  const [state, setState] = useState(fromUrl);
  let { value } = state;
  if (state.key !== key) {
    // A link or the back button led here.
    const next = fromUrl();
    setState(next);
    value = next.value;
  }
  const change = (update: Partial<T>) => {
    setState((s) => {
      const next = { ...s.value, ...update };
      const query = write(next).toString();
      const url = `${window.location.pathname}${query && `?${query}`}`;
      window.history.replaceState(window.history.state, "", url);
      return { ...s, value: next };
    });
  };
  return [value, change] as const;
}
