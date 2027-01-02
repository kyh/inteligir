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

const open = async (connection: string, onLost: () => void) =>
  await openDB<Schema>(nameOf(connection), 2, {
    terminated: onLost,
    upgrade: (db, version, _next, tx) => {
      if (version < 1) {
        db.createObjectStore("agreed");
        db.createObjectStore("progress");
        db.createObjectStore("text");
      }

      // WARNING: version 1 passed attachments by, so what the site has is gone through once more.
      if (version === 1) {
        void tx.objectStore("progress").clear();
      }
    },
  });

/** What one connection remembers, in this device's own database. */
export const openMemory = async (connection: string) => {
  let lost = false;

  const reopen = async () => {
    lost = false;

    return await open(connection, () => {
      lost = true;
    });
  };

  let db = await reopen();

  // WARNING: a phone closes the database of an app it put aside, and may say so only when it is used.
  const withDb = async <T>(ask: (held: typeof db) => Promise<T>) => {
    if (lost) {
      db = await reopen();
    }

    try {
      return await ask(db);
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== "InvalidStateError") {
        throw error;
      }

      db = await reopen();

      return await ask(db);
    }
  };

  const memory: DeviceMemory = {
    forget: async (path) => {
      await withDb(async (held) => {
        const tx = held.transaction(["agreed", "text"], "readwrite");

        await Promise.all([
          tx.objectStore("agreed").delete(path),
          tx.objectStore("text").delete(path),
          tx.done,
        ]);
      });
    },
    keep: async (path, agreed, text) => {
      await withDb(async (held) => {
        const tx = held.transaction(["agreed", "text"], "readwrite");

        await Promise.all([
          tx.objectStore("agreed").put(agreed, path),
          ...(text === undefined ? [] : [tx.objectStore("text").put(text, path)]),
          tx.done,
        ]);
      });
    },
    load: async () =>
      await withDb(async (held) => {
        const tx = held.transaction(["agreed", "progress"]);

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
      }),
    saveProgress: async (progress) => {
      await withDb(async (held) => await held.put("progress", progress, PROGRESS));
    },
    textOf: async (path) => (await withDb(async (held) => await held.get("text", path))) ?? null,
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
