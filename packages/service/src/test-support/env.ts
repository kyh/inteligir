/**
 * What every suite runs on: a folder of its own for files, a fixed auth secret and no key that
 * would bill. A shell's Blob token moves aside, for the store's contract suite alone.
 */
export const setSuiteEnv = (fileFolder: string) => {
  process.env.FILE_STORE_DIR = fileFolder;
  process.env.AI_GATEWAY_API_KEY = "";
  process.env.BETTER_AUTH_SECRET = "suite-only-better-auth-secret-000000000000";
  process.env.SUITE_BLOB_READ_WRITE_TOKEN = process.env.BLOB_READ_WRITE_TOKEN ?? "";
  process.env.BLOB_READ_WRITE_TOKEN = "";
};

/** The Blob token `setSuiteEnv` moved aside, or "" when the shell named none. */
export const suiteBlobToken = () => (process.env.SUITE_BLOB_READ_WRITE_TOKEN ?? "").trim();

/** Has the service, imported after this call, run as the Vercel deployment at `host`. */
export const deployAt = (host: string) => {
  process.env.VERCEL_URL = host;
};

/** Has the service, imported after this call, count no request against a limit. */
export const turnRateLimitOff = () => {
  process.env.RATE_LIMIT_DISABLED = "true";
};

/** Has the service, imported after this call, keep vaults in `dir`, on a stand-in for Obsidian's client. */
export const turnVaultOn = (dir: string, clientCommand: string) => {
  process.env.VAULT_ENABLED = "true";
  process.env.VAULT_DIR = dir;
  process.env.VAULT_CLIENT_COMMAND = clientCommand;
};
