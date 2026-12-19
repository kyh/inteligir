import { deferred } from "@repo/contract/deferred";
import { sameBody } from "@repo/contract/workspace/derive-file";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import type { HeldNote, NoteSave, NoteSaved } from "@repo/contract/workspace/held-note";
import { BODY_MAX_BYTES, bodyBytes } from "@repo/contract/workspace/workspace-wire";

import type { NoteHost, NoteStanding, Reach, UnsentNote, UnsentNotes } from "../host-io.ts";

export interface StoredNote {
  readonly blocks: readonly BodyBlock[];
  readonly version: number;
  readonly title: string;
  readonly deleted: boolean;
}

interface SentSave {
  readonly save: NoteSave;
  readonly outlives: boolean;
}

type SaveGate = "answer" | "fail" | "hold";

export type MemoryNotes = ReturnType<typeof memoryNotes>;

export const memoryNotes = () => {
  const stored = new Map<string, StoredNote>();
  const followers = new Map<string, Set<(standing: NoteStanding) => void>>();
  const sent: SentSave[] = [];
  const held: (() => void)[] = [];
  const unheldFiles = new Set<string>();
  let gate: SaveGate = "answer";
  let reads = 0;
  const kept = new Map<string, UnsentNote>();
  let deviceFull = false;

  const unsent: UnsentNotes = {
    read: (fileId) => kept.get(fileId) ?? null,
    write: (fileId, note) => {
      if (note === null) {
        kept.delete(fileId);
      } else if (deviceFull) {
        return false;
      } else {
        kept.set(fileId, note);
      }

      return true;
    },
  };

  const tell = (fileId: string) => {
    const note = stored.get(fileId);

    if (note === undefined) {
      return;
    }

    for (const listener of followers.get(fileId) ?? []) {
      listener({ deleted: note.deleted, version: note.version });
    }
  };

  const answer = ({ baseVersion, blocks, id }: NoteSave) => {
    const note = stored.get(id);

    if (note === undefined) {
      return { kind: "missing" } satisfies NoteSaved;
    }

    if (note.deleted) {
      return { kind: "deleted" } satisfies NoteSaved;
    }

    if (bodyBytes(blocks) > BODY_MAX_BYTES) {
      return { kind: "full" } satisfies NoteSaved;
    }

    if (blocks.some(({ block }) => unheldFiles.has(block.id))) {
      return { kind: "file-missing" } satisfies NoteSaved;
    }

    if (note.version !== baseVersion) {
      return (
        sameBody(note.blocks, blocks) ? { kind: "saved", version: note.version } : { kind: "stale" }
      ) satisfies NoteSaved;
    }

    stored.set(id, { ...note, blocks, version: note.version + 1 });
    tell(id);

    return { kind: "saved", version: note.version + 1 } satisfies NoteSaved;
  };

  const host = (reach: Reach) =>
    ({
      follow: (fileId, listener) => {
        const listeners = followers.get(fileId) ?? new Set();
        listeners.add(listener);
        followers.set(fileId, listeners);

        return () => {
          listeners.delete(listener);
        };
      },
      reach,
      read: async (fileId) => {
        reads += 1;

        if (!reach.get()) {
          throw new Error("no connection");
        }

        const note = stored.get(fileId);
        const read: HeldNote | null = note === undefined ? null : { ...note };

        return await Promise.resolve(read);
      },
      save: async (save, outlives) => {
        sent.push({ outlives, save });

        if (gate === "hold") {
          const through = deferred();
          held.push(() => {
            through.resolve();
          });
          await through.promise;
        }

        if (gate === "fail" || !reach.get()) {
          throw new Error("the network failed the save");
        }

        return answer(save);
      },
      unsent,
    }) satisfies NoteHost;

  return {
    host,
    kept: (fileId: string) => kept.get(fileId) ?? null,
    note: (fileId: string) => stored.get(fileId),
    reads: () => reads,
    seed: (
      fileId: string,
      blocks: readonly BodyBlock[],
      options: { readonly title?: string; readonly deleted?: boolean } = {},
    ) => {
      stored.set(fileId, {
        blocks,
        deleted: options.deleted ?? false,
        title: options.title ?? "Item",
        version: 1,
      });
    },
    sent,
    fillDevice: () => {
      deviceFull = true;
    },
    gate: (next: SaveGate) => {
      gate = next;
    },
    release: () => {
      for (const through of held.splice(0)) {
        through();
      }
    },
    saveElsewhere: (fileId: string, blocks: readonly BodyBlock[]) => {
      const note = stored.get(fileId);

      if (note === undefined) {
        throw new Error(`no note ${fileId}`);
      }

      stored.set(fileId, { ...note, blocks, version: note.version + 1 });
      tell(fileId);
    },
    setDeleted: (fileId: string, deleted: boolean) => {
      const note = stored.get(fileId);

      if (note === undefined) {
        throw new Error(`no note ${fileId}`);
      }

      stored.set(fileId, { ...note, deleted });
      tell(fileId);
    },
    remove: (fileId: string) => {
      stored.delete(fileId);
    },
    loseFileOf: (blockId: string) => {
      unheldFiles.add(blockId);
    },
  };
};
