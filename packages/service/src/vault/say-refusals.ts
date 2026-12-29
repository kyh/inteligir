import { ORPCError, os } from "@orpc/server";
import { VaultPathError } from "@repo/contract/vault/vault-path";

import { RefusalError } from "./refusal-error.ts";

/** Answers what the vault refused with its reason, which `vaultBase` declares. */
export const sayRefusals = os.middleware(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error instanceof RefusalError || error instanceof VaultPathError) {
      throw new ORPCError("UNPROCESSABLE_CONTENT", { cause: error, message: error.message });
    }

    throw error;
  }
});
