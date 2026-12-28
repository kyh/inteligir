/** Keeps the engine running beside the disk the vault is on. */
export interface VaultHost {
  /** The origin the engine answers on, started first when it isn't up. */
  open: () => Promise<string>;
  /** Deletes the engine, the copy of the vault and the Obsidian sign-in. */
  remove: () => Promise<void>;
}
