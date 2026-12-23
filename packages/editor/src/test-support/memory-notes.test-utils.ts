import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import type { NoteSynced } from "@repo/contract/workspace/held-note";
import { BODY_MAX_BYTES, bodyBytes } from "@repo/contract/workspace/workspace-wire";
import * as Y from "yjs";

import { BODY_DOCS } from "../headless/body/body-doc.ts";
import type { KeptDoc, NoteHost, Reach } from "../host-io.ts";

interface StoredNote {
  readonly blocks: readonly BodyBlock[];
  readonly doc: Uint8Array | null;
  readonly deleted: boolean;
}

export type MemoryNotes = ReturnType<typeof memoryNotes>;

/** A device's copies of its notes in memory, which outlive a closed note as IndexedDB's do. */
const memoryDevice = () => {
  const copies = new Map<string, { readonly doc: Y.Doc; saved: Uint8Array | null }>();

  return (fileId: string, doc: Y.Doc) => {
    const copy = copies.get(fileId) ?? { doc: new Y.Doc(), saved: null };
    copies.set(fileId, copy);
    Y.applyUpdate(doc, Y.encodeStateAsUpdate(copy.doc));

    const store = (update: Uint8Array) => {
      Y.applyUpdate(copy.doc, update);
    };

    doc.on("update", store);

    return {
      keepSaved: (saved) => {
        copy.saved = saved;
      },
      loaded: Promise.resolve(copy.saved),
      stop: () => {
        doc.off("update", store);
      },
    } satisfies KeptDoc;
  };
};

/** A server of notes in memory, merging bodies the way the real one does. */
export const memoryNotes = () => {
  const stored = new Map<string, StoredNote>();
  const followers = new Map<string, Set<() => void>>();
  const keep = memoryDevice();
  const unsynced = new Set<string>();
  let syncs = 0;

  const tell = (fileId: string) => {
    for (const listener of followers.get(fileId) ?? []) {
      listener();
    }
  };

  const answer = (fileId: string, update: Uint8Array, vector: Uint8Array) => {
    const note = stored.get(fileId);

    if (note === undefined) {
      return { kind: "missing" } satisfies NoteSynced;
    }

    if (note.deleted) {
      return { kind: "deleted" } satisfies NoteSynced;
    }

    const { held, merged } = BODY_DOCS.merge(note.doc, note.blocks, update);
    let doc = held;
    let kind: "synced" | "full" | "too-large" = "synced";

    if (merged === null) {
      stored.set(fileId, { ...note, doc });
    } else if (merged.blocks === null) {
      kind = "too-large";
    } else if (bodyBytes(merged.blocks) > BODY_MAX_BYTES) {
      kind = "full";
    } else {
      doc = merged.state;
      stored.set(fileId, { ...note, blocks: merged.blocks, doc });
    }

    return { kind, ...BODY_DOCS.reply(doc, vector) } satisfies NoteSynced;
  };

  const host = (reach: Reach, making: (fileId: string) => boolean = () => false) =>
    ({
      follow: (fileId, listener) => {
        const listeners = followers.get(fileId) ?? new Set();
        listeners.add(listener);
        followers.set(fileId, listeners);

        return () => {
          listeners.delete(listener);
        };
      },
      keep,
      making,
      reach,
      sync: async (fileId, update, vector) => {
        syncs += 1;

        if (!reach.get()) {
          throw new Error("no connection");
        }

        return await Promise.resolve(answer(fileId, update, vector));
      },
      unsynced: (fileId) => ({
        saved: () => {
          unsynced.delete(fileId);
        },
        typed: () => {
          unsynced.add(fileId);
        },
      }),
    }) satisfies NoteHost;

  return {
    blocks: (fileId: string) => stored.get(fileId)?.blocks ?? null,
    host,
    seed: (fileId: string, blocks: readonly BodyBlock[]) => {
      stored.set(fileId, { blocks, deleted: false, doc: null });
    },
    /** A write from elsewhere, as the agent's: laid onto the document and told to followers. */
    write: (fileId: string, blocks: readonly BodyBlock[]) => {
      const note = stored.get(fileId);

      if (note !== undefined) {
        stored.set(fileId, {
          ...note,
          blocks,
          doc: note.doc === null ? null : BODY_DOCS.lay(note.doc, blocks),
        });
        tell(fileId);
      }
    },
    purge: (fileId: string) => {
      stored.delete(fileId);
      tell(fileId);
    },
    remove: (fileId: string) => {
      const note = stored.get(fileId);

      if (note !== undefined) {
        stored.set(fileId, { ...note, deleted: true });
        tell(fileId);
      }
    },
    syncs: () => syncs,
    /** The notes a device was told hold typing the server lacks. */
    unsynced,
  };
};
