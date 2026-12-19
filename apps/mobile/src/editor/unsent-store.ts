import type { KvStorage } from "@repo/client/waiting-saves";
import { parseUnsentNote } from "@repo/contract/workspace/unsent-note";
import type { UnsentNote } from "@repo/contract/workspace/unsent-note";

const PREFIX = "unsent:";

export interface UnsentStore {
  readonly read: (fileId: string) => Promise<UnsentNote | null>;
  readonly write: (fileId: string, note: UnsentNote | null) => Promise<void>;
  readonly clear: () => Promise<void>;
}

export const createUnsentStore = (storage: KvStorage) =>
  ({
    clear: async () => {
      const held = await storage.getAllKeys();
      const keys = held.filter((key) => key.startsWith(PREFIX));
      await Promise.all(
        keys.map(async (key) => {
          await storage.removeItem(key);
        }),
      );
    },
    read: async (fileId) => {
      const text = await storage.getItem(`${PREFIX}${fileId}`);

      return text === null ? null : parseUnsentNote(text);
    },
    write: async (fileId, note) => {
      await (note === null
        ? storage.removeItem(`${PREFIX}${fileId}`)
        : storage.setItem(`${PREFIX}${fileId}`, JSON.stringify(note)));
    },
  }) satisfies UnsentStore;
