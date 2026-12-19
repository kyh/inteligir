import type { ContainerKind } from "@repo/contract/items/item-kind";
import { compareTreeNodes } from "@repo/contract/workspace/item-tree";

export interface ContainerNode {
  readonly id: string;
  readonly kind: ContainerKind;
  readonly parentId: string | null;
  readonly title: string;
}

interface FolderRow {
  readonly id: string;
  readonly kind: ContainerKind;
  readonly name: string;
  readonly depth: number;
  readonly label: string;
}

export const containerBranches = <T extends ContainerNode>(containers: readonly T[]) => {
  const children = new Map<string | null, T[]>();
  const ids = new Set(containers.map((container) => container.id));

  for (const container of containers) {
    const parent =
      container.parentId !== null && ids.has(container.parentId) ? container.parentId : null;

    const siblings = children.get(parent) ?? [];
    siblings.push(container);
    children.set(parent, siblings);
  }

  for (const siblings of children.values()) {
    siblings.sort(compareTreeNodes);
  }

  return children;
};

export const folderPaths = (containers: readonly ContainerNode[]) => {
  const children = containerBranches(containers);
  const rows: FolderRow[] = [];

  const walk = (parent: string | null, depth: number, above: string) => {
    for (const container of children.get(parent) ?? []) {
      const label = above === "" ? container.title : `${above} / ${container.title}`;
      rows.push({ depth, id: container.id, kind: container.kind, label, name: container.title });
      walk(container.id, depth + 1, label);
    }
  };

  walk(null, 0, "");

  return rows;
};
