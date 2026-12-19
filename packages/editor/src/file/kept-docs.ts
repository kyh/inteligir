import { IndexeddbPersistence } from "y-indexeddb";
import type { Doc } from "yjs";

import { deferred } from "@repo/contract/deferred";

import type { KeptDoc } from "@repo/editor/host-io";

const PREFIX = "note:";

/** A note's document kept in the page's IndexedDB, so typing outlives a reload or going offline. */
export const keptOnDevice = (fileId: string, doc: Doc) => {
  const kept = new IndexeddbPersistence(`${PREFIX}${fileId}`, doc);

  return {
    loaded: (async () => {
      await kept.whenSynced;
    })(),
    stop: () => {
      void kept.destroy();
    },
  } satisfies KeptDoc;
};

const deleted = async (name: string) => {
  const done = deferred();
  const asked = indexedDB.deleteDatabase(name);

  for (const event of ["success", "error", "blocked"]) {
    asked.addEventListener(event, () => {
      done.resolve();
    });
  }

  await done.promise;
};

/** Forgets every note kept on this device, as signing out does. */
export const forgetKeptDocs = async () => {
  const held = await indexedDB.databases();

  await Promise.allSettled(
    held.flatMap(({ name }) => (name?.startsWith(PREFIX) === true ? [deleted(name)] : [])),
  );
};
