import type { vaultEngineContract } from "@repo/contract/vault/engine-contract";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { RouterContractClient } from "@orpc/contract";

import { deriveSecret } from "../auth/site-secret.ts";

export type FetchEngine = (url: string, init: RequestInit) => Promise<Response>;

export type EngineClient = RouterContractClient<typeof vaultEngineContract>;

/** What opens the engine, which only the site knows. */
export const engineToken = async () => await deriveSecret("vault-engine");

export const createEngineClient = ({
  fetch: fetchEngine = async (url, init) => await fetch(url, init),
  originOf,
}: {
  fetch?: FetchEngine;
  originOf: () => Promise<string> | string;
}) =>
  createORPCClient<EngineClient>(
    new RPCLink({
      fetch: async (url, init) => await fetchEngine(url, init),
      headers: async () => ({ authorization: `Bearer ${await engineToken()}` }),
      origin: originOf,
    }),
  );
