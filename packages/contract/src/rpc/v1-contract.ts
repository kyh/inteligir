import type { RouterContractClient } from "@orpc/contract";

import { vaultContract } from "./vault-contract.ts";

export const v1Contract = { vault: vaultContract };

export type V1Client = RouterContractClient<typeof v1Contract>;
