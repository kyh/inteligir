import {
  isTextPath,
  parseFolderPath,
  parseNotePath,
  parseVaultPath,
} from "@repo/contract/vault/vault-path";

import { readingOverview } from "../meaning/read-notes.ts";
import { notesRelatedTo, searchMeaning } from "../meaning/search-meaning.ts";
import type { SavedPage } from "../pages/saved-page.ts";
import {
  BOOKMARKS_FOLDER,
  filledNote,
  IMAGES_FOLDER,
  linkIn,
  normalLink,
  noteNameOf,
  noteOf,
} from "../pages/saved-page.ts";
import { replaceIn } from "./note-text.ts";
import type { Replacement } from "./note-text.ts";
import { RefusalError } from "./refusal-error.ts";
import { searchWords } from "./search.ts";
import { bestOfBoth } from "./best-of-both.ts";
import { changeVault, findFile, listFiles } from "./vault-store.ts";
import type { VaultChanges } from "./vault-store.ts";

/** Why nothing is found or written by what notes are about. */
export const MEANING_OFF =
  "Search by meaning is off. It is turned on in the Inteligir plugin's settings, in Obsidian.";

const TEXT_MAX = 200_000;

const versionOf = (hash: string) => hash.slice(0, 16);

const foldersOf = (path: string) => {
  const segments = path.split("/").slice(0, -1);

  return segments.map((_, index) => segments.slice(0, index + 1).join("/"));
};

const freePath = (spelled: string, taken: readonly string[]) => {
  const files = new Map(taken.map((path) => [path.toLowerCase(), path]));

  const folders = new Map(taken.flatMap(foldersOf).map((folder) => [folder.toLowerCase(), folder]));

  let folder = "";

  for (const segment of spelled.split("/").slice(0, -1)) {
    const next = folder === "" ? segment : `${folder}/${segment}`;
    const file = files.get(next.toLowerCase());

    if (file !== undefined) {
      throw new RefusalError(`"${file}" is a file, so nothing can go inside it.`);
    }

    folder = folders.get(next.toLowerCase()) ?? next;
  }

  const name = spelled.slice(spelled.lastIndexOf("/") + 1);
  const path = folder === "" ? name : `${folder}/${name}`;
  const file = files.get(path.toLowerCase());

  if (file !== undefined) {
    throw new RefusalError(`"${file}" already exists.`);
  }

  if (folders.has(path.toLowerCase())) {
    throw new RefusalError(`"${path}" already exists, as a folder.`);
  }

  return path;
};

/** Where topic pages go, which are written from every other note. */
export const TOPICS_FOLDER = "Topics";

const topicPath = (name: string) => `${TOPICS_FOLDER}/${name}.md`;

const topicPageIn = (files: readonly { readonly path: string }[], name: string) => {
  const asked = topicPath(name).toLowerCase();

  return files.find(({ path }) => path.toLowerCase() === asked)?.path ?? null;
};

const pathsIn = async (files: VaultChanges) => {
  const held = await files.list();

  return held.map(({ path }) => path);
};

const noSuchFile = (path: string) => new RefusalError(`There is no "${path}" in the vault.`);

const textOf = (path: string, file: Awaited<ReturnType<typeof findFile>>) => {
  if (file === null || file.hash === null) {
    throw noSuchFile(path);
  }

  if (file.text === null) {
    throw new RefusalError(`"${path}" isn't a text file, so it can't be read as a note.`);
  }

  return { hash: file.hash, text: file.text };
};

export const createNote = async (userId: string, spelled: string, text: string) => {
  const asked = parseNotePath(spelled);

  return await changeVault(userId, async (files) => {
    const path = freePath(asked, await pathsIn(files));

    return { path, version: versionOf(files.putText(path, text)) };
  });
};

export const deleteNote = async (userId: string, spelled: string) => {
  const path = parseVaultPath(spelled);

  return await changeVault(userId, async (files) => {
    if ((await files.find(path)) === null) {
      throw noSuchFile(path);
    }

    files.remove(path);

    return { path };
  });
};

export const editNote = async (
  userId: string,
  spelled: string,
  { edits, version }: { edits: readonly Replacement[]; version: string },
) => {
  const path = parseVaultPath(spelled);

  return await changeVault(userId, async (files) => {
    const { hash, text } = textOf(path, await files.find(path));

    if (versionOf(hash) !== version) {
      throw new RefusalError(
        `"${path}" changed since you read it. Read it again, then make your edit.`,
      );
    }

    return { path, version: versionOf(files.putText(path, replaceIn(text, edits))) };
  });
};

export const listNotes = async (userId: string, spelledFolder: string, limit: number) => {
  const folder = parseFolderPath(spelledFolder);
  const files = await listFiles(userId);

  const held = files
    .filter(({ path }) => folder === "" || path.startsWith(`${folder}/`))
    .toSorted((a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime());

  return {
    files: held.slice(0, limit).map(({ bytes, modifiedAt, path }) => ({
      bytes,
      modified: modifiedAt.toISOString(),
      path,
    })),
    total: held.length,
  };
};

export const moveNote = async (userId: string, from: string, to: string) => {
  const source = parseVaultPath(from);
  const target = parseVaultPath(to);

  return await changeVault(userId, async (files) => {
    const file = await files.find(source);

    if (file === null) {
      throw noSuchFile(source);
    }

    // WARNING: a device tells a note from an attachment by its name, so a renamed one would be stuck here.
    if ((file.text !== null) !== isTextPath(target)) {
      throw new RefusalError(
        `"${target}" is the name of another kind of file. Keep the extension.`,
      );
    }

    const paths = await pathsIn(files);

    const path = freePath(
      target,
      paths.filter((held) => held !== source),
    );

    if (path !== source) {
      files.remove(source);

      if (file.text !== null) {
        files.putText(path, file.text);
      } else if (file.hash !== null) {
        files.putAttachment(path, { bytes: file.bytes, hash: file.hash });
      }
    }

    return { path };
  });
};

export const readNote = async (userId: string, spelled: string, from: number) => {
  const path = parseVaultPath(spelled);
  const { hash, text } = textOf(path, await findFile(userId, path));
  const end = from + TEXT_MAX;

  return {
    next: end < text.length ? end : null,
    path,
    text: text.slice(from, end),
    version: versionOf(hash),
  };
};

const RECENT_MAX = 100;

/** The notes changed last, without the attachments beside them. */
export const recentNotes = async (userId: string) => {
  const files = await listFiles(userId);
  const notes = files.filter(({ path }) => isTextPath(path));

  return {
    notes: notes
      .toSorted((a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime())
      .slice(0, RECENT_MAX)
      .map(({ modifiedAt, path }) => ({ modified: modifiedAt.toISOString(), path })),
    total: notes.length,
  };
};

/** Writes a note over the version somebody read, or answers null when it has changed since. */
export const saveNote = async (
  userId: string,
  spelled: string,
  { text, version }: { text: string; version: string },
) => {
  const path = parseVaultPath(spelled);

  return await changeVault(userId, async (files) => {
    const { hash } = textOf(path, await files.find(path));

    return { version: versionOf(hash) === version ? versionOf(files.putText(path, text)) : null };
  });
};

export const searchNotes = async (
  userId: string,
  { folder, limit, query }: { folder: string; limit: number; query: string },
) => {
  const ask = { folder: parseFolderPath(folder), limit, query };
  const [worded, meant] = await Promise.all([searchWords(userId, ask), searchMeaning(userId, ask)]);

  return bestOfBoth(
    worded,
    meant.map(({ passage, path }) => ({ lines: [passage], path })),
    limit,
  );
};

/** The topic page of this name, whatever its case, or null. */
export const findTopicPage = async (userId: string, name: string) =>
  topicPageIn(await listFiles(userId), name);

/** Keeps a topic's page. One that is there already is replaced only when asked `again`. */
export const keepTopicPage = async (
  userId: string,
  { again, name, text }: { again: boolean; name: string; text: string },
) =>
  await changeVault(userId, async (files) => {
    const held = await files.list();
    const there = topicPageIn(held, name);

    if (there !== null && !again) {
      return { path: there, written: false };
    }

    const path =
      there ??
      freePath(
        topicPath(name),
        held.map((file) => file.path),
      );

    files.putText(path, text);

    return { path, written: true };
  });

export const relatedNotes = async (userId: string, spelled: string, limit: number) => {
  const path = parseVaultPath(spelled);
  textOf(path, await findFile(userId, path));

  // WARNING: asked before the notes: a reading that ends in between then has them asked for once more.
  const { notes: all, on, problem, read } = await readingOverview(userId);

  if (!on) {
    throw new RefusalError(MEANING_OFF);
  }

  const notes = await notesRelatedTo(userId, path, limit);

  return {
    notes: notes ?? [],
    ready: notes !== null && (read === all || problem !== null),
  };
};

const savedFrom = async (files: VaultChanges, link: string) => {
  const { host, pathname } = new URL(link);
  const part = `${host}${pathname.replace(/\/$/u, "")}`;

  const notes = await files.notesHolding(`${BOOKMARKS_FOLDER}/`, part);
  const path = notes.find(({ top }) => linkIn(top) === link)?.path;
  const file = path === undefined ? null : await files.find(path);

  return path === undefined || file === null ? null : { path, text: file.text ?? "" };
};

const freeNoteName = (paths: readonly string[], page: SavedPage) => {
  const name = noteNameOf(page);
  const taken = new Set(paths.map((path) => path.toLowerCase()));

  for (let count = 1; ; count += 1) {
    const path = `${BOOKMARKS_FOLDER}/${name}${count === 1 ? "" : ` ${String(count)}`}.md`;

    if (!taken.has(path.toLowerCase())) {
      return path;
    }
  }
};

const putImagesBeside = async (files: VaultChanges, note: string, page: SavedPage) => {
  const folder = `${note.slice(0, note.lastIndexOf("/"))}/${IMAGES_FOLDER}`;
  const held = new Set(await pathsIn(files));

  for (const { bytes, name } of page.images) {
    if (!held.has(`${folder}/${name}`)) {
      files.putImage(`${folder}/${name}`, bytes);
    }
  }
};

/** Keeps a page as a note in the bookmarks folder. A link that has its note already answers that. */
export const keepPage = async (userId: string, page: SavedPage) => {
  const link = normalLink(page.url);

  return await changeVault(userId, async (files) => {
    const saved = await savedFrom(files, link);

    if (saved !== null) {
      const filled = filledNote(saved.text, page);

      if (filled !== null) {
        await putImagesBeside(files, saved.path, page);
        files.putText(saved.path, replaceIn(saved.text, [{ newText: filled, oldText: "" }]));
      }

      return { created: false, path: saved.path };
    }

    const paths = await pathsIn(files);
    const path = freePath(freeNoteName(paths, page), paths);
    await putImagesBeside(files, path, page);
    files.putText(path, noteOf(page, link));

    return { created: true, path };
  });
};
