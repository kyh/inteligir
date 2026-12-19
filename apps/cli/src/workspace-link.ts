import { CLIENT_BUILD_HEADER } from "@repo/contract/client-build";
import { V1_RPC_PATH } from "@repo/contract/rpc/v1-contract";
import { RPCLink } from "@orpc/client/fetch";
import { RetryAfterLinkPlugin } from "@orpc/client/plugins";

import type { Held } from "./credentials.ts";
import { BUILD } from "./product.ts";

export const workspaceLink = (held: Held, network: { fetch: typeof fetch; userAgent: string }) =>
  new RPCLink({
    fetch: async (request, init) => await network.fetch(request, init),
    headers: {
      authorization: `Bearer ${held.bearer}`,
      [CLIENT_BUILD_HEADER]: BUILD,
      "user-agent": network.userAgent,
    },
    origin: held.site,
    plugins: [new RetryAfterLinkPlugin()],
    url: V1_RPC_PATH,
  });
