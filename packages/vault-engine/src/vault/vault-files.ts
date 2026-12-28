import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { RefusalError } from "../refusal-error.ts";
import { isTextPath, resolveInVault } from "./note-path.ts";

interface VaultFile {
  readonly path: string;
  readonly bytes: number;
  readonly modifiedAt: Date;
}

interface TextRead {
  readonly text: string;
  /** Names exactly this content: an edit hands it back, and is refused once the file moved on. */
  readonly version: string;
}

export interface Replacement {
  readonly oldText: string;
  readonly newText: string;
}

const versionOf = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex").slice(0, 16);

const decode = (vaultPath: string, bytes: Buffer) => {
  try {
    // ignoreBOM keeps a byte order mark in the text, so an edit writes it back.
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new RefusalError(`"${vaultPath}" isn't text.`);
  }
};

const countOf = (text: string, passage: string) => text.split(passage).length - 1;

const replaceOnce = (text: string, { newText, oldText }: Replacement) => {
  if (oldText === "") {
    const gap = text === "" || text.endsWith("\n") ? "" : "\n";

    return `${text}${gap}${newText}`;
  }

  const found = countOf(text, oldText);
  const quoted = oldText.length > 80 ? `${oldText.slice(0, 80)}…` : oldText;

  if (found === 0) {
    throw new RefusalError(`The note doesn't hold this passage: "${quoted}". Read it again.`);
  }

  if (found > 1) {
    throw new RefusalError(
      `The note holds this passage ${String(found)} times: "${quoted}". Quote more of it.`,
    );
  }

  const at = text.indexOf(oldText);

  return `${text.slice(0, at)}${newText}${text.slice(at + oldText.length)}`;
};

/**
 * The vault's files on disk. Every call is synchronous, so nothing in this process comes between a
 * check and the write it allows; the sync client is another process, and the window left to it is
 * the one between a read and a rename.
 */
export const createVaultFiles = ({ root, scratch }: { root: string; scratch: string }) => {
  fs.mkdirSync(root, { recursive: true });
  // Beside the vault, never in it: the sync client would upload a half-written file.
  fs.mkdirSync(scratch, { recursive: true });

  const exists = (vaultPath: string) => fs.existsSync(resolveInVault(root, vaultPath));

  const readBytes = (vaultPath: string) => {
    const file = resolveInVault(root, vaultPath);
    const stat = fs.statSync(file, { throwIfNoEntry: false });

    if (stat === undefined) {
      throw new RefusalError(`There is no "${vaultPath}" in the vault.`);
    }

    if (!stat.isFile()) {
      throw new RefusalError(`"${vaultPath}" is a folder.`);
    }

    return fs.readFileSync(file);
  };

  const place = (vaultPath: string, bytes: Buffer | string, expected: string | null) => {
    const target = resolveInVault(root, vaultPath);
    const draft = path.join(scratch, randomUUID());
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(draft, bytes);

    try {
      if (expected !== null && versionOf(readBytes(vaultPath)) !== expected) {
        throw new RefusalError(
          `"${vaultPath}" changed since you read it. Read it again, then make your edit.`,
        );
      }

      fs.renameSync(draft, target);
    } finally {
      fs.rmSync(draft, { force: true });
    }
  };

  const list = () => {
    const found: VaultFile[] = [];

    const walk = (folder: string) => {
      for (const entry of fs.readdirSync(path.join(root, folder), { withFileTypes: true })) {
        if (entry.name.startsWith(".")) {
          continue;
        }

        const vaultPath = folder === "" ? entry.name : `${folder}/${entry.name}`;

        if (entry.isDirectory()) {
          walk(vaultPath);
        } else if (entry.isFile()) {
          const stat = fs.statSync(path.join(root, vaultPath), { throwIfNoEntry: false });

          if (stat !== undefined) {
            found.push({ bytes: stat.size, modifiedAt: stat.mtime, path: vaultPath });
          }
        }
      }
    };

    walk("");

    return found;
  };

  /** Two names that differ only in case are one file on a Mac, an iPhone and Windows. */
  const refuseTaken = (vaultPath: string, moving: string | null) => {
    const folded = vaultPath.toLowerCase();

    const taken = list().find(
      (file) => file.path !== moving && file.path.normalize("NFC").toLowerCase() === folded,
    );

    if (taken !== undefined) {
      throw new RefusalError(`"${taken.path}" already exists.`);
    }

    if (exists(vaultPath) && vaultPath !== moving && moving?.toLowerCase() !== folded) {
      throw new RefusalError(`"${vaultPath}" already exists, as a folder.`);
    }
  };

  /** The path with each folder spelled as the vault already spells it, for the same reason. */
  const adoptFolders = (vaultPath: string) => {
    const segments = vaultPath.split("/");
    const name = segments.pop() ?? "";
    let folder = "";

    for (const segment of segments) {
      const parent = path.join(root, folder);

      const siblings = fs.existsSync(parent)
        ? fs.readdirSync(parent, { withFileTypes: true }).filter((entry) => entry.isDirectory())
        : [];

      const same =
        siblings.find((entry) => entry.name === segment) ??
        siblings.find((entry) => entry.name.toLowerCase() === segment.toLowerCase());

      folder = path.posix.join(folder, same?.name ?? segment);
    }

    return path.posix.join(folder, name);
  };

  const readText = (vaultPath: string) => {
    const bytes = readBytes(vaultPath);

    if (!isTextPath(vaultPath)) {
      throw new RefusalError(
        `"${vaultPath}" isn't a note or a text file, so it can't be read as one.`,
      );
    }

    return { text: decode(vaultPath, bytes), version: versionOf(bytes) } satisfies TextRead;
  };

  return {
    create(spelled: string, text: string) {
      const vaultPath = adoptFolders(spelled);
      refuseTaken(vaultPath, null);
      place(vaultPath, text, null);

      return { path: vaultPath, version: versionOf(Buffer.from(text)) };
    },

    edit(vaultPath: string, version: string, replacements: readonly Replacement[]) {
      const read = readText(vaultPath);

      if (read.version !== version) {
        throw new RefusalError(
          `"${vaultPath}" changed since you read it. Read it again, then make your edit.`,
        );
      }

      let next = read.text;

      for (const replacement of replacements) {
        next = replaceOnce(next, replacement);
      }

      place(vaultPath, next, version);

      return versionOf(Buffer.from(next));
    },

    exists,

    list,

    move(from: string, spelled: string) {
      readBytes(from);
      const to = adoptFolders(spelled);
      refuseTaken(to, from);
      const target = resolveInVault(root, to);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.renameSync(resolveInVault(root, from), target);

      return to;
    },

    /** Puts bytes at a path whatever is there: how an older version comes back. */
    put(vaultPath: string, bytes: Buffer) {
      place(vaultPath, bytes, null);
    },

    readText,

    remove(vaultPath: string) {
      readBytes(vaultPath);
      fs.rmSync(resolveInVault(root, vaultPath));
    },
  };
};

export type VaultFiles = ReturnType<typeof createVaultFiles>;
