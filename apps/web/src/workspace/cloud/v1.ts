import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { retryUnlessRefused } from "@repo/client/workspace-cache";
import type { V1Queries } from "@repo/client/workspace-cache";
import { v1Client } from "@repo/contract/rpc/call-outcome";
import type { SessionEnd, V1Transport } from "@repo/contract/rpc/call-outcome";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import { QueryClient } from "@tanstack/react-query";

export interface CloudWire {
  readonly client: V1Client;
  readonly orpc: V1Queries;
}

export const createCloudWire = (
  transport: V1Transport,
  onSessionEnd: (end: SessionEnd) => void,
) => {
  const client = v1Client(transport, onSessionEnd);

  return { client, orpc: createTanstackQueryUtils(client) } satisfies CloudWire;
};

export const createPageQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      mutations: { networkMode: "online" },
      queries: {
        networkMode: "online",
        refetchOnWindowFocus: false,
        retry: retryUnlessRefused,
      },
    },
  }) satisfies QueryClient;
