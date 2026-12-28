import fs from "node:fs";
import path from "node:path";

import { RefusalError } from "../refusal-error.ts";

/** What Obsidian refuses in a file name on at least one of the systems it runs on. */
const FORBIDDEN = /[\\:*?"<>|\p{Cc}]/u;

const NAME_MAX_BYTES = 255;

const TEXT_EXTENSIONS: ReadonlySet<string> = new Set([
  ".base",
  ".canvas",
  ".css",
  ".csv",
  ".html",
  ".json",
  ".md",
  ".svg",
  ".txt",
  ".yaml",
  ".yml",
]);

const NOTE_EXTENSIONS: ReadonlySet<string> = new Set([".base", ".canvas", ".md"]);

const checkSegment = (segment: string) => {
  // Obsidian's settings, our own history and every other hidden folder start with a dot, and so
  // does a climb out of the vault.
  if (segment.startsWith(".")) {
    throw new RefusalError(
      `"${segment}" can't be reached: names that start with a dot are off limits.`,
    );
  }

  if (FORBIDDEN.test(segment)) {
    throw new RefusalError(`"${segment}" holds a character a file name can't: \\ : * ? " < > |`);
  }

  if (/[. ]$/u.test(segment)) {
    throw new RefusalError(`"${segment}" can't end with a dot or a space.`);
  }

  if (Buffer.byteLength(segment) > NAME_MAX_BYTES) {
    throw new RefusalError(`"${segment.slice(0, 40)}…" is too long for a file name.`);
  }
};

/** A path inside the vault, spelled the one way the vault spells it, or a refusal. */
export const parseVaultPath = (spelled: string) => {
  const segments = spelled
    .normalize("NFC")
    .split("/")
    .filter((segment) => segment !== "");

  if (segments.length === 0) {
    throw new RefusalError("Name a file, such as Projects/Garden.md.");
  }

  for (const segment of segments) {
    checkSegment(segment);
  }

  return segments.join("/");
};

/** The same, for a folder, where the vault itself is the empty path. */
export const parseFolderPath = (spelled: string) =>
  /^\/*$/u.test(spelled) ? "" : parseVaultPath(spelled);

/** A path for a new note: `.md` unless it already names a kind Obsidian writes. */
export const parseNotePath = (spelled: string) => {
  const parsed = parseVaultPath(spelled);

  return NOTE_EXTENSIONS.has(path.extname(parsed).toLowerCase())
    ? parsed
    : parseVaultPath(`${parsed}.md`);
};

export const isTextPath = (vaultPath: string) =>
  TEXT_EXTENSIONS.has(path.extname(vaultPath).toLowerCase());

/** Where a vault path is on disk, refused when a link along the way leads out of the vault. */
export const resolveInVault = (root: string, vaultPath: string) => {
  const target = path.join(root, vaultPath);
  let existing = target;

  while (!fs.existsSync(existing)) {
    existing = path.dirname(existing);
  }

  const inside = path.relative(fs.realpathSync(root), fs.realpathSync(existing));

  if (inside === ".." || inside.startsWith(`..${path.sep}`) || path.isAbsolute(inside)) {
    throw new RefusalError(`"${vaultPath}" leads outside the vault.`);
  }

  return target;
};
