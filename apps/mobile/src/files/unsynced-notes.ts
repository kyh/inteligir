import { serialLock } from "@repo/client/serial-lock";
import type { KvStorage } from "@repo/client/waiting-saves";

const PREFIX = "unsynced-note:";

const keysIn = async (storage: KvStorage) => {
  const keys = await storage.getAllKeys();

  return keys.filter((key) => key.startsWith(PREFIX));
};

export interface UnsyncedNotes {
  readonly load: () => Promise<void>;
  readonly ids: () => readonly string[];
  readonly mark: (fileId: string, holds: boolean) => Promise<void>;
}

/**
 * The notes whose typing is only on this iPhone. The typing itself sits in the editor's own web
 * storage, which nothing can read once the note closes, so the app keeps the list beside it.
 */
export const createUnsyncedNotes = (storage: KvStorage) => {
  const held = new Set<string>();
  const lock = serialLock();

  return {
    ids: () => [...held],
    load: async () => {
      for (const key of await keysIn(storage)) {
        held.add(key.slice(PREFIX.length));
      }
    },
    mark: async (fileId, holds) => {
      if (held.has(fileId) === holds) {
        return;
      }

      if (holds) {
        held.add(fileId);
      } else {
        held.delete(fileId);
      }

      await lock(async () => {
        await (holds
          ? storage.setItem(`${PREFIX}${fileId}`, "")
          : storage.removeItem(`${PREFIX}${fileId}`));
      });
    },
  } satisfies UnsyncedNotes;
};

export const clearUnsyncedNotes = async (storage: KvStorage) => {
  for (const key of await keysIn(storage)) {
    await storage.removeItem(key);
  }
};
