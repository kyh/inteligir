import type { Agreed, DeviceMemory, Progress } from "@repo/vault-sync/device-ports";
import { deleteDB, openDB } from "idb";
import type { DBSchema } from "idb";

interface Schema extends DBSchema {
  agreed: { key: string; value: Agreed };
  progress: { key: string; value: Progress };
  text: { key: string; value: string };
}

const PROGRESS = "progress";

const nameOf = (connection: string) => `inteligir-${connection}`;

/** What one connection remembers, in this device's own database. */
export const openMemory = async (connection: string) => {
  const db = await openDB<Schema>(nameOf(connection), 1, {
    upgrade: (fresh) => {
      fresh.createObjectStore("agreed");
      fresh.createObjectStore("progress");
      fresh.createObjectStore("text");
    },
  });

  const memory: DeviceMemory = {
    forget: async (path) => {
      const tx = db.transaction(["agreed", "text"], "readwrite");

      await Promise.all([
        tx.objectStore("agreed").delete(path),
        tx.objectStore("text").delete(path),
        tx.done,
      ]);
    },
    keep: async (path, agreed, text) => {
      const tx = db.transaction(["agreed", "text"], "readwrite");

      await Promise.all([
        tx.objectStore("agreed").put(agreed, path),
        ...(text === undefined ? [] : [tx.objectStore("text").put(text, path)]),
        tx.done,
      ]);
    },
    load: async () => {
      const tx = db.transaction(["agreed", "progress"]);

      const [paths, agreed, progress] = await Promise.all([
        tx.objectStore("agreed").getAllKeys(),
        tx.objectStore("agreed").getAll(),
        tx.objectStore("progress").get(PROGRESS),
      ]);

      const known = new Map<string, Agreed>();

      for (const [index, path] of paths.entries()) {
        const value = agreed[index];

        if (value !== undefined) {
          known.set(path, value);
        }
      }

      return { agreed: known, progress: progress ?? { cursor: 0, stuck: [] } };
    },
    saveProgress: async (progress) => {
      await db.put("progress", progress, PROGRESS);
    },
    textOf: async (path) => (await db.get("text", path)) ?? null,
  };

  return {
    close: () => {
      db.close();
    },
    memory,
  };
};

export const deleteMemory = async (connection: string) => {
  await deleteDB(nameOf(connection));
};
