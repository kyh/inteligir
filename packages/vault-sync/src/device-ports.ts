export interface FileStat {
  readonly bytes: number;
  /** When it last changed, in milliseconds. */
  readonly modified: number;
}

/** The vault's files on this device, by their path in the vault. */
export interface DeviceFiles {
  readonly list: () => ReadonlyMap<string, FileStat>;
  /** Null once the file is gone. */
  readonly read: (path: string) => Promise<Uint8Array | null>;
  readonly rename: (from: string, to: string) => Promise<void>;
  readonly stat: (path: string) => Promise<FileStat | null>;
  /** Puts the file where the person can bring it back from. */
  readonly trash: (path: string) => Promise<void>;
  /** Writes over the file as it was at `expected`, or over nothing for null. False when it changed. */
  readonly writeBytes: (
    path: string,
    bytes: Uint8Array,
    expected: FileStat | null,
  ) => Promise<boolean>;
  /** Writes over exactly `expected`, or over nothing for null. False when something else is there. */
  readonly writeText: (path: string, text: string, expected: string | null) => Promise<boolean>;
}

/** A file as it was when this device and the site last agreed on it. */
export interface Agreed extends FileStat {
  /** `seen` when it was deleted here while this ran, and `asked` when the person said so. */
  readonly gone?: "asked" | "seen" | undefined;
  readonly hash: string;
}

export interface Progress {
  /** The last of the site's changes this device has gone through. */
  readonly cursor: number;
  /** Files of the site's that couldn't be written here, to try again. */
  readonly stuck: readonly string[];
}

/**
 * What a device remembers between runs.
 *
 * WARNING: never keep it in the vault. Another sync would carry it to a device that has only some of
 * the files, and that device would report the rest deleted.
 */
export interface DeviceMemory {
  readonly forget: (path: string) => Promise<void>;
  /** `text` is left out when the one kept is still right. */
  readonly keep: (path: string, agreed: Agreed, text?: string) => Promise<void>;
  readonly load: () => Promise<{
    readonly agreed: ReadonlyMap<string, Agreed>;
    readonly progress: Progress;
  }>;
  readonly saveProgress: (progress: Progress) => Promise<void>;
  readonly textOf: (path: string) => Promise<string | null>;
}
