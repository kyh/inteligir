/** Keeps each account's engine running beside the disk its vault is on. */
export interface VaultHost {
  /** The origin the account's engine answers on, started first when it isn't up. */
  open: (accountId: string) => Promise<string>;
  /** Deletes the engine, the copy of the vault, its history and the Obsidian sign-in. */
  remove: (accountId: string) => Promise<void>;
}
