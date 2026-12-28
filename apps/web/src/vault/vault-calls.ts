import type { V1Queries } from "@repo/client/workspace-cache";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, use } from "react";

import { signInHref } from "#/lib/next-path.ts";
import { showRefusal } from "#/workspace/cloud/show-refusal.ts";
import { createCloudWire } from "#/workspace/cloud/v1.ts";

type VaultCalls = V1Queries["vault"];

const VaultCallsContext = createContext<VaultCalls | null>(null);

export const VaultCallsProvider = VaultCallsContext.Provider;

export const useVaultCalls = () => {
  const calls = use(VaultCallsContext);

  if (calls === null) {
    throw new Error("useVaultCalls needs a VaultCallsProvider above it");
  }

  return calls;
};

export const createVaultCalls = () =>
  createCloudWire(
    { fetch: async (request) => await fetch(request), origin: window.location.origin },
    (end) => {
      if (end !== "outdated") {
        window.location.assign(signInHref(window.location));
      }
    },
  ).orpc.vault;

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
    onError: showRefusal(fallback),
    // Refused too: what refused it is on the page once it reads again.
    onSettled: refresh,
  };
};
