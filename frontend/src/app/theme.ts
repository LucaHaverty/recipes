import { useEffect } from "react";
import { useSettings } from "@/lib/api/settings";
import type { Theme } from "@/lib/api/types/Theme";

const key = "theme";

function apply(theme: string) {
  document.documentElement.dataset.theme = theme;
}

/** Before the first paint, from what this device showed last time. */
export function applySavedTheme() {
  apply(localStorage.getItem(key) ?? ("dark" satisfies Theme));
}

export function useTheme() {
  const theme = useSettings().data?.theme;
  useEffect(() => {
    if (!theme) return;
    apply(theme);
    localStorage.setItem(key, theme);
  }, [theme]);
}
