import type { RouterContractClient } from "@orpc/contract";

import { vaultContract } from "./vault/vault-contract.ts";

/** The API's single source of truth: @repo/service implements it, clients type against it. */
export const contract = {
  vault: vaultContract,
};

type Contract = typeof contract;

export type ContractClient = RouterContractClient<Contract>;
