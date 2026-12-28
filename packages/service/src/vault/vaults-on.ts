import { env } from "../env.ts";

/** Whether this site keeps vaults at all. */
export const vaultsOn = () => env.VAULT_ENABLED;
