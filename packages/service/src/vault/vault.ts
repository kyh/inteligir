import path from "node:path";

import { env } from "../env.ts";
import { createEngineClient } from "./engine-client.ts";
import { localVaultHost } from "./local-vault-host.ts";
import type { VaultHost } from "./vault-host.ts";
import { vercelVaultHost } from "./vercel-vault-host.ts";

const LOCAL =
  env.VERCEL === undefined
    ? localVaultHost({
        client: env.VAULT_CLIENT === undefined ? undefined : path.resolve(env.VAULT_CLIENT),
        dir: path.resolve(env.VAULT_DIR),
      })
    : null;

const HOST: VaultHost = LOCAL ?? vercelVaultHost({ space: env.VERCEL_ENV ?? "production" });

/** Stops the engine this server started beside it. */
export const stopLocalVault = async () => {
  await LOCAL?.stop();
};

/** The vault's engine, found or started by the call itself. */
export const vaultEngine = createEngineClient({ originOf: HOST.open });

export const removeVault = async () => {
  await HOST.remove();
};
