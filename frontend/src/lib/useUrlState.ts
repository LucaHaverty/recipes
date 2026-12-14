import { useCallback, useState } from "react";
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
  // Stays the same function, so that memoized parts of a page can skip redrawing.
  const change = useCallback(
    (update: Partial<T>) => {
      setState((s) => {
        const next = { ...s.value, ...update };
        const query = write(next).toString();
        const url = `${window.location.pathname}${query && `?${query}`}`;
        window.history.replaceState(window.history.state, "", url);
        return { ...s, value: next };
      });
    },
    [write],
  );
  return [value, change] as const;
}
