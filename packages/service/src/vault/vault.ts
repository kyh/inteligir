import path from "node:path";

import { env, onVercel, vercelEnv } from "../env.ts";
import { createEngineClient } from "./engine-client.ts";
import { localVaultHost } from "./local-vault-host.ts";
import type { VaultHost } from "./vault-host.ts";
import { vercelVaultHost } from "./vercel-vault-host.ts";

const LOCAL = onVercel()
  ? null
  : localVaultHost({ clientCommand: env.VAULT_CLIENT_COMMAND, dir: path.resolve(env.VAULT_DIR) });

const HOST: VaultHost = LOCAL ?? vercelVaultHost({ space: vercelEnv() ?? "production" });

/** Stops the engine this server started beside it. */
export const stopLocalVault = async () => {
  await LOCAL?.stop();
};

/** The vault's engine, found or started by the call itself. */
export const vaultEngine = createEngineClient({ originOf: HOST.open });

export const removeVault = async () => {
  await HOST.remove();
};
