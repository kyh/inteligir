import type { z } from "zod";

import { compareText } from "./order-key.ts";
import type { folderCountSchema } from "./workspace-wire.ts";

type FolderCount = z.infer<typeof folderCountSchema>;

export interface FolderNode {
  readonly id: string;
  readonly parentId: string | null;
  readonly title: string;
}

export const byTitle = (a: Pick<FolderNode, "id" | "title">, b: Pick<FolderNode, "id" | "title">) =>
  compareText(a.title.toLowerCase(), b.title.toLowerCase()) || compareText(a.id, b.id);

/** The workspace's live folders, by the folder each is in. */
export class FolderTree {
  private readonly nodes = new Map<string, FolderNode>();
  private readonly children = new Map<string | null, FolderNode[]>();

  constructor(nodes: readonly FolderNode[]) {
    for (const node of nodes) {
      this.nodes.set(node.id, node);
    }

    for (const node of nodes) {
      const parent = this.liveParentOf(node.parentId, node.id);
      const siblings = this.children.get(parent) ?? [];
      siblings.push(node);
      this.children.set(parent, siblings);
    }

    for (const siblings of this.children.values()) {
      siblings.sort(byTitle);
    }
  }

  has(id: string) {
    return this.nodes.has(id);
  }

  liveParentOf(parentId: string | null, of?: string) {
    return parentId !== null && parentId !== of && this.nodes.has(parentId) ? parentId : null;
  }

  subtree(id: string) {
    const tree = new Set<string>();
    const pending = this.nodes.has(id) ? [id] : [];

    for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
      if (!tree.has(next)) {
        tree.add(next);
        pending.push(...(this.children.get(next) ?? []).map((child) => child.id));
      }
    }

    return tree;
  }

  /** Every folder, a parent before its children, with the files filed anywhere under it. */
  counts(direct: ReadonlyMap<string, number>) {
    const counted: FolderCount[] = [];
    const seen = new Set<string>();

    const walk = (parent: string | null) => {
      let sum = 0;

      for (const { id, parentId, title } of this.children.get(parent) ?? []) {
        if (!seen.has(id)) {
          seen.add(id);
          const folder = { files: 0, id, parentId: this.liveParentOf(parentId, id), title };
          counted.push(folder);
          folder.files = (direct.get(id) ?? 0) + walk(id);
          sum += folder.files;
        }
      }

      return sum;
    };

    walk(null);

    return counted;
  }
}
