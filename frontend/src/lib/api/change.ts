import { useMutation, useQueryClient } from "@tanstack/react-query";

/**
 * Runs a change, then waits for everything on screen to refresh. Prices, costs and lists all depend
 * on each other, and with one user a full refresh is cheap.
 */
export function useChange<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => client.invalidateQueries() });
}
