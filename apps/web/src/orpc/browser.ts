import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";

import type { ContractClient } from "@repo/contract";
import { logErrorsWhen } from "@repo/contract/client/log-errors";

import { isDevelopment } from "#/lib/env.ts";

const getBrowserOrigin = () => {
  if (typeof window === "undefined") {
    throw new TypeError(
      "The browser RPC link does not run on the server: prefetch this query in the page (#/orpc/server.tsx).",
    );
  }

  return window.location.origin;
};

const link = new RPCLink({
  headers: () => ({ "x-orpc-source": "nextjs-react" }),
  interceptors: [logErrorsWhen(isDevelopment)],
  origin: getBrowserOrigin,
  url: "/api/orpc",
});

const client: ContractClient = createORPCClient(link);

export const orpc = createTanstackQueryUtils(client);
