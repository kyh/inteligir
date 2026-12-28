import type { RouterContractClient } from "@orpc/contract";

import { accountContract } from "./account-contract.ts";
import { vaultContract } from "./vault-contract.ts";
import { workspaceContract } from "./workspace-contract.ts";

export const V1_RPC_PATH = "/v1/rpc";

/** Where a page is saved into the vault with a save key. */
export const VAULT_SAVE_PATH = "/v1/vault/save";

export const v1Contract = {
  account: accountContract,
  vault: vaultContract,
  workspace: workspaceContract,
};

type V1Contract = typeof v1Contract;

export type V1Client = RouterContractClient<V1Contract>;
