import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { LoggedOutError } from "@/lib/api/client";
import { sessionKey } from "@/lib/api/session";

/** Goes back to the login page when the server no longer knows this browser. */
function onError(error: Error) {
  if (error instanceof LoggedOutError) void client.invalidateQueries({ queryKey: sessionKey });
}

export const client = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
  defaultOptions: {
    queries: { retry: (failures, error) => !(error instanceof LoggedOutError) && failures < 3 },
  },
});
