import type { RouterContractClient } from "@orpc/contract";

import { connectionsContract } from "./connections/connections-contract.ts";
import { vaultContract } from "./vault/vault-contract.ts";

/** The API's single source of truth: @repo/service implements it, clients type against it. */
export const contract = {
  connections: connectionsContract,
  vault: vaultContract,
};

type Contract = typeof contract;

export type ContractClient = RouterContractClient<Contract>;
