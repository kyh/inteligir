import type { RouterContractClient } from "@orpc/contract";

import { pluginsContract } from "./plugins/plugins-contract.ts";
import { vaultContract } from "./vault/vault-contract.ts";
import { workflowsContract } from "./workflows/workflows-contract.ts";

/** The API's single source of truth: @repo/service implements it, clients type against it. */
export const contract = {
  plugins: pluginsContract,
  vault: vaultContract,
  workflows: workflowsContract,
};

type Contract = typeof contract;

export type ContractClient = RouterContractClient<Contract>;
