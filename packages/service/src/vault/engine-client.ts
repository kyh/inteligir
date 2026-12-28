import { createHmac } from "node:crypto";

import { VAULT_BY_HEADER } from "@repo/contract/rpc/vault-contract";
import type { vaultEngineContract } from "@repo/contract/rpc/vault-contract";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { RouterContractClient } from "@orpc/contract";

import { deriveSecret } from "../derive-secret.ts";

export type FetchEngine = (url: string, init: RequestInit) => Promise<Response>;

export interface EngineCaller {
  readonly accountId: string;
  /** Whom a change is recorded under. */
  readonly by: string;
}

export type EngineClient = RouterContractClient<typeof vaultEngineContract, EngineCaller>;

/** What opens one account's engine, and no other's. */
export const engineToken = (accountId: string) =>
  createHmac("sha256", deriveSecret("vault-engine")).update(accountId).digest("base64url");

export const createEngineClient = ({
  fetch: fetchEngine = async (url, init) => await fetch(url, init),
  originOf,
}: {
  fetch?: FetchEngine;
  originOf: (accountId: string) => Promise<string> | string;
}): EngineClient =>
  createORPCClient(
    new RPCLink<EngineCaller>({
      fetch: async (url, init) => await fetchEngine(url, init),
      headers: ({ context }) => ({
        authorization: `Bearer ${engineToken(context.accountId)}`,
        [VAULT_BY_HEADER]: encodeURIComponent(context.by),
      }),
      origin: async ({ context }) => await originOf(context.accountId),
    }),
  );
