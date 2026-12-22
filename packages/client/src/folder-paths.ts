import { byTitle } from "@repo/contract/workspace/folder-tree";
import type { FolderNode } from "@repo/contract/workspace/folder-tree";

interface FolderRow {
  readonly id: string;
  readonly name: string;
  readonly depth: number;
  readonly label: string;
}

/** The folders in each folder, by title; one whose parent is not listed sits at the top. */
export const foldersByParent = <T extends FolderNode>(folders: readonly T[]) => {
  const children = new Map<string | null, T[]>();
  const ids = new Set(folders.map((folder) => folder.id));

  for (const folder of folders) {
    const parent = folder.parentId !== null && ids.has(folder.parentId) ? folder.parentId : null;
    const siblings = children.get(parent) ?? [];
    siblings.push(folder);
    children.set(parent, siblings);
  }

  for (const siblings of children.values()) {
    siblings.sort(byTitle);
  }

  return children;
};

export const folderPaths = (folders: readonly FolderNode[]) => {
  const children = foldersByParent(folders);
  const rows: FolderRow[] = [];

  const walk = (parent: string | null, depth: number, above: string) => {
    for (const { id, title } of children.get(parent) ?? []) {
      const label = above === "" ? title : `${above} / ${title}`;
      rows.push({ depth, id, label, name: title });
      walk(id, depth + 1, label);
    }
  };

  walk(null, 0, "");

  return rows;
};
