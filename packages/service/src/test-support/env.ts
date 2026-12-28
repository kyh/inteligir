export const OWNER_PASSWORD = "a suite's own password";

/** Has the service, imported after this call, keep its vault in `dir`, on a stand-in for Obsidian's client. */
export const setSuiteEnv = (dir: string, clientCommand: string) => {
  process.env.OWNER_PASSWORD = OWNER_PASSWORD;
  process.env.VAULT_CLIENT_COMMAND = clientCommand;
  process.env.VAULT_DIR = dir;
};
