import { createORPCClient, onError } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { SIGN_IN_PATH, V1_RPC_PATH } from "@repo/contract/paths";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import { isOrpcError, UnauthorizedError } from "@repo/contract/rpc/v1-errors";
import { toast } from "@repo/ui/lib/toast";
import { QueryClient, useQueryClient } from "@tanstack/react-query";
import { createContext, use } from "react";

const READ_TRIES = 2;

const isRefusal = (cause: Error) => isOrpcError(cause) && cause.defined;

export const createVaultCalls = () => {
  const client = createORPCClient<V1Client>(
    new RPCLink({
      interceptors: [
        onError((cause: unknown) => {
          if (isOrpcError(cause) && cause.code === UnauthorizedError.code) {
            window.location.assign(SIGN_IN_PATH);
          }
        }),
      ],
      origin: window.location.origin,
      url: V1_RPC_PATH,
    }),
  );

  return createTanstackQueryUtils(client.vault);
};

export const createPageQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        // One refused in the vault's own words would be refused again.
        retry: (failures, error) => failures < READ_TRIES && !isRefusal(error),
      },
    },
  });

const VaultCallsContext = createContext<ReturnType<typeof createVaultCalls> | null>(null);

export const VaultCallsProvider = VaultCallsContext.Provider;

export const useVaultCalls = () => {
  const calls = use(VaultCallsContext);

  if (calls === null) {
    throw new Error("useVaultCalls needs a VaultCallsProvider above it");
  }

  return calls;
};

/** Reads the page's answers again once a change lands. */
export const useRefresh = () => {
  const queryClient = useQueryClient();
  const calls = useVaultCalls();

  return async () => {
    await queryClient.invalidateQueries({ queryKey: calls.key() });
  };
};

/** What a button's change does after: the page reads again, or says why it couldn't. */
export const useChange = (fallback: string) => {
  const refresh = useRefresh();

  return {
    onError: (cause: Error) => {
      toast.error(refusalText(cause, fallback));
    },
    // Refused too: what refused it is on the page once it reads again.
    onSettled: refresh,
  };
};
