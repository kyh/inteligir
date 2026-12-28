import { os } from "./orpc.ts";
import { vaultRouter } from "./vault/vault-router.ts";

/** `os.router` fails to compile if any contract procedure is missing or mistyped. */
export const appRouter = os.router({
  vault: vaultRouter,
});
