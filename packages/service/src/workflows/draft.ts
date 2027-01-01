import {
  isTextPath,
  parseFolderPath,
  parseNotePath,
  parseVaultPath,
} from "@repo/contract/vault/vault-path";
import type { Deed } from "@repo/contract/workflows/workflows-schema";

import { hashOf } from "../vault/content-hash.ts";
import { freePath } from "../vault/free-path.ts";
import { replaceIn } from "../vault/note-text.ts";
import type { Replacement } from "../vault/note-text.ts";
import { RefusalError } from "../vault/refusal-error.ts";
import { canKeep, findFile, listFiles } from "../vault/vault-store.ts";
import type { VaultChanges } from "../vault/vault-store.ts";

const CHANGED_MAX = 30;

const REMOVED_MAX = 5;

interface Entry {
  readonly before: string | null;
  readonly now: string | null;
}

/** A note as a step found it and as it leaves it, null where there is none. */
export interface Change extends Entry {
  readonly path: string;
}

/** The vault moved on while a step worked on its draft. Taken again, the step finds it as it is. */
export class DraftOutdatedError extends Error {
  override readonly name = "DraftOutdatedError";
}

const within = (folder: string, path: string) =>
  folder === "" || path.toLowerCase().startsWith(`${folder.toLowerCase()}/`);

const refuseUnkeepable = (path: string, text: string) => {
  if (!canKeep(text)) {
    throw new RefusalError(`"${path}" would be too long, or hold characters a note can't.`);
  }
};

const deedsOf = (entries: ReadonlyMap<string, Entry>, movedFrom: ReadonlyMap<string, string>) => {
  const left = new Set(movedFrom.values());
  const deeds: Deed[] = [];

  for (const [path, { before, now }] of entries) {
    const from = movedFrom.get(path);

    if (from !== undefined && now !== null) {
      deeds.push({ did: "moved", path: from, to: path });
    } else if (now === null && before !== null && !left.has(path)) {
      deeds.push({ did: "removed", path, to: null });
    } else if (now !== null && now !== before) {
      deeds.push({ did: before === null ? "made" : "changed", path, to: null });
    }
  }

  return deeds;
};

/**
 * The notes of some folders as a step may change them, and the one note it is about wherever that is.
 * Nothing it does is in the vault until `keepDraft`, so a step is done whole or not at all.
 */
export const openDraft = async (
  userId: string,
  {
    folders: spelled,
    mayRemove,
    note,
  }: { folders: readonly string[]; mayRemove: boolean; note: string | null },
) => {
  const folders = spelled.map(parseFolderPath);
  const held = await listFiles(userId);
  let entries: ReadonlyMap<string, Entry> = new Map();
  let movedFrom: ReadonlyMap<string, string> = new Map();

  const isIn = (path: string) => folders.some((folder) => within(folder, path));

  const paths = () => [
    ...held.map(({ path }) => path).filter((path) => !entries.has(path)),
    ...[...entries].flatMap(([path, { now }]) => (now === null ? [] : [path])),
  ];

  const open = async (spelledPath: string) => {
    const path = parseVaultPath(spelledPath);

    if (path !== note && !isIn(path)) {
      throw new RefusalError(`"${path}" isn't in a folder you were given.`);
    }

    const entry = entries.get(path);

    if (entry !== undefined) {
      if (entry.now === null) {
        throw new RefusalError(`There is no "${path}" any more.`);
      }

      return { entry, path, text: entry.now };
    }

    const file = await findFile(userId, path);

    if (file === null) {
      throw new RefusalError(`There is no "${path}" in the vault.`);
    }

    if (file.text === null) {
      throw new RefusalError(`"${path}" isn't a note.`);
    }

    return { entry: { before: file.text, now: file.text }, path, text: file.text };
  };

  const take = (next: Readonly<Record<string, Entry>>, moves = movedFrom) => {
    const changed = new Map([...entries, ...Object.entries(next)]);
    const deeds = deedsOf(changed, moves);

    if (deeds.length > CHANGED_MAX) {
      throw new RefusalError(`You changed ${String(CHANGED_MAX)} notes, which is the most.`);
    }

    if (deeds.filter(({ did }) => did === "removed").length > REMOVED_MAX) {
      throw new RefusalError(`You removed ${String(REMOVED_MAX)} notes, which is the most.`);
    }

    entries = changed;
    movedFrom = moves;
  };

  const target = (path: string, others: readonly string[]) => {
    const free = freePath(path, others);

    if (!isIn(free)) {
      throw new RefusalError(`"${free}" isn't in a folder you were given.`);
    }

    return free;
  };

  return {
    changes: () =>
      [...entries].flatMap(([path, { before, now }]) =>
        before === now ? [] : [{ before, now, path } satisfies Change],
      ),

    create: (spelledPath: string, text: string) => {
      const path = target(parseNotePath(spelledPath), paths());
      refuseUnkeepable(path, text);
      take({ [path]: { before: entries.get(path)?.before ?? null, now: text } });

      return path;
    },

    deeds: () => deedsOf(entries, movedFrom),

    edit: async (
      spelledPath: string,
      edits: readonly Replacement[],
      check: (next: string, before: string) => void,
    ) => {
      const { entry, path, text } = await open(spelledPath);
      const next = replaceIn(text, edits);
      refuseUnkeepable(path, next);
      check(next, text);
      take({ [path]: { before: entry.before, now: next } });

      return path;
    },

    list: () => paths().filter((path) => isIn(path) && isTextPath(path)),

    move: async (from: string, to: string) => {
      const { entry, path, text } = await open(from);

      const moved = target(
        parseNotePath(to),
        paths().filter((other) => other !== path),
      );

      if (moved === path) {
        return path;
      }

      const origin = movedFrom.get(path) ?? (entry.before === null ? undefined : path);
      const moves = [...movedFrom].filter(([at]) => at !== path);

      take(
        {
          [moved]: { before: entries.get(moved)?.before ?? null, now: text },
          [path]: { before: entry.before, now: null },
        },
        new Map(origin === undefined || origin === moved ? moves : [...moves, [moved, origin]]),
      );

      return moved;
    },

    read: async (spelledPath: string) => {
      const { path, text } = await open(spelledPath);

      return { path, text };
    },

    remove: async (spelledPath: string) => {
      const { entry, path } = await open(spelledPath);

      if (!mayRemove) {
        throw new RefusalError("You may not remove notes.");
      }

      take(
        { [path]: { before: entry.before, now: null } },
        new Map([...movedFrom].filter(([at]) => at !== path)),
      );

      return path;
    },
  };
};

export type Draft = Awaited<ReturnType<typeof openDraft>>;

/** Writes what a draft changed, if the vault still has those notes as the draft found them. */
export const writeChanges = async (files: VaultChanges, changes: readonly Change[]) => {
  const held = await files.list();
  const gone = new Set(changes.flatMap(({ now, path }) => (now === null ? [path] : [])));
  const others = held.map(({ path }) => path).filter((path) => !gone.has(path));

  for (const { before, path } of changes) {
    // oxlint-disable-next-line no-await-in-loop -- a change finds a few files, each on its own
    const file = await files.find(path);

    if ((file?.hash ?? null) !== (before === null ? null : hashOf(before))) {
      throw new DraftOutdatedError("A note changed while a workflow worked on it");
    }

    if (before === null && freePath(path, others) !== path) {
      throw new DraftOutdatedError("A folder changed while a workflow worked on its notes");
    }
  }

  for (const path of gone) {
    files.remove(path);
  }

  for (const { now, path } of changes) {
    if (now !== null) {
      files.putText(path, now);
    }
  }
};
