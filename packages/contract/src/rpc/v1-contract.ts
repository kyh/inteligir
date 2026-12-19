import type { RouterContractClient } from "@orpc/contract";

import { accountContract } from "./account-contract.ts";
import { workspaceContract } from "./workspace-contract.ts";

export const V1_RPC_PATH = "/v1/rpc";

export const v1Contract = {
  account: accountContract,
  workspace: workspaceContract,
};

type V1Contract = typeof v1Contract;

export type V1Client = RouterContractClient<V1Contract>;
