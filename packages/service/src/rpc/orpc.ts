import { v1Contract } from "@repo/contract/rpc/v1-contract";
import { implement } from "@orpc/server";

export const os = implement(v1Contract);
