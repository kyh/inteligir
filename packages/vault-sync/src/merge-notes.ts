import { diff3Merge } from "node-diff3";

// WARNING: only prose. A merge by lines can leave a canvas or a base that Obsidian can't open.
const PROSE = /\.(?:md|txt)$/iu;

/**
 * Two edits of one note as one note, or null when both changed the same lines. `before` is the note
 * they both began from.
 */
export const mergeNotes = (
  path: string,
  { before, here, there }: { before: string; here: string; there: string },
) => {
  if (!PROSE.test(path)) {
    return null;
  }

  const regions = diff3Merge(here.split("\n"), before.split("\n"), there.split("\n"), {
    excludeFalseConflicts: true,
  });

  const lines: string[] = [];

  for (const { ok } of regions) {
    if (ok === undefined) {
      return null;
    }

    lines.push(...ok);
  }

  return lines.join("\n");
};
