export const encode = (text: string) => new TextEncoder().encode(text);

/** Null for bytes that aren't UTF-8. */
export const decode = (bytes: Uint8Array) => {
  try {
    // WARNING: ignoreBOM keeps a byte order mark in the text, so the text's hash stays the file's.
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
};

// WARNING: Obsidian can run on a browser years old, with no Uint8Array.toHex or fromBase64.
const hexOf = (byte: number) => byte.toString(16).padStart(2, "0");

/** SHA-256 in hex, as the site names a version. */
export const hashOf = async (bytes: Uint8Array) => {
  const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));

  return Array.from(new Uint8Array(digest), hexOf).join("");
};

export const fromBase64 = (data: string) =>
  Uint8Array.from(atob(data), (character) => character.codePointAt(0) ?? 0);
