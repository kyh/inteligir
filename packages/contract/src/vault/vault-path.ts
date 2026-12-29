const FORBIDDEN = /[\\:*?"<>|\p{Cc}]/u;

const NAME_MAX_BYTES = 255;

const TEXT_EXTENSIONS: ReadonlySet<string> = new Set([
  "base",
  "canvas",
  "css",
  "csv",
  "html",
  "json",
  "md",
  "svg",
  "txt",
  "yaml",
  "yml",
]);

const NOTE_EXTENSIONS: ReadonlySet<string> = new Set(["base", "canvas", "md"]);

const extensionOf = (path: string) => /[^/]\.(?<extension>[^./]+)$/u.exec(path)?.groups?.extension;

/** A path no file in the vault can have. The message says why, in words for whoever named it. */
export class VaultPathError extends Error {
  override readonly name = "VaultPathError";
}

const checkSegment = (segment: string) => {
  // WARNING: a leading dot names Obsidian's settings, a hidden folder or a climb out of the vault.
  if (segment.startsWith(".")) {
    throw new VaultPathError(
      `"${segment}" can't be reached: names that start with a dot are off limits.`,
    );
  }

  if (FORBIDDEN.test(segment)) {
    throw new VaultPathError(`"${segment}" holds a character a file name can't: \\ : * ? " < > |`);
  }

  if (/[. ]$/u.test(segment)) {
    throw new VaultPathError(`"${segment}" can't end with a dot or a space.`);
  }

  if (new TextEncoder().encode(segment).length > NAME_MAX_BYTES) {
    throw new VaultPathError(`"${segment.slice(0, 40)}…" is too long for a file name.`);
  }
};

/** A path inside the vault, spelled the one way the vault spells it, or a refusal. */
export const parseVaultPath = (spelled: string) => {
  const segments = spelled
    .normalize("NFC")
    .split("/")
    .filter((segment) => segment !== "");

  if (segments.length === 0) {
    throw new VaultPathError("Name a file, such as Projects/Garden.md.");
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

  return NOTE_EXTENSIONS.has(extensionOf(parsed)?.toLowerCase() ?? "")
    ? parsed
    : parseVaultPath(`${parsed}.md`);
};

export const isTextPath = (path: string) =>
  TEXT_EXTENSIONS.has(extensionOf(path)?.toLowerCase() ?? "");

/** Whether a file is spelled as the vault spells it, so one path names it everywhere. */
export const isVaultPath = (path: string) => {
  try {
    return parseVaultPath(path) === path;
  } catch {
    return false;
  }
};
