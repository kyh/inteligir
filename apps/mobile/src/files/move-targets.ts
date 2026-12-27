import type { FolderNode } from "@repo/contract/workspace/folder-tree";

/** The folders a file can move to: every one, but for a folder not itself or one inside it. */
export const foldersToMoveTo = <T extends FolderNode>(folders: readonly T[], moving: string) => {
  const inside = new Set([moving]);
  let before = 0;

  while (inside.size > before) {
    before = inside.size;

    for (const { id, parentId } of folders) {
      if (parentId !== null && inside.has(parentId)) {
        inside.add(id);
      }
    }
  }

  return folders.filter(({ id }) => !inside.has(id));
};
