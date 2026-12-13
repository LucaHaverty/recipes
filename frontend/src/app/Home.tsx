import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Health } from "@/lib/api/types/Health";

/** Proves the whole stack is connected. Replaced by the library. */
export function Home() {
  const health = useQuery({ queryKey: ["health"], queryFn: () => api<Health>("/health") });
  return (
    <>
      <h1 className="text-title font-semibold">Recipes</h1>
      <p className="text-muted" role="status">
        {health.isPending && "Connecting…"}
        {health.isError && `Not connected: ${health.error.message}`}
        {health.data && `Connected. Version ${health.data.version}`}
      </p>
    </>
  );
}
