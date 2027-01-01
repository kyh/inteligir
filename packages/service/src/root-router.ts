import { os } from "./orpc.ts";
import { pluginsRouter } from "./plugins/plugins-router.ts";
import { vaultRouter } from "./vault/vault-router.ts";
import { workflowsRouter } from "./workflows/workflows-router.ts";

/** `os.router` fails to compile if any contract procedure is missing or mistyped. */
export const appRouter = os.router({
  plugins: pluginsRouter,
  vault: vaultRouter,
  workflows: workflowsRouter,
});
