import { CONTAINER_KINDS } from "@repo/contract/files/file-kind";
import type { FileKind } from "@repo/contract/files/file-kind";
import { lineOf, parentRefusal } from "@repo/contract/workspace/cell-rules";
import type { ParentNode, ParentTarget } from "@repo/contract/workspace/cell-rules";
import { titleKey } from "@repo/contract/workspace/derive-file";
import { noteFields } from "@repo/contract/workspace/file-makes";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { FOLDER_NAME_MAX, folderPathNames } from "@repo/contract/workspace/workspace-wire";
import { file } from "@repo/db/workspace-schema";
import { and, eq, inArray, isNull, or } from "drizzle-orm";

import { mintWorkspaceId } from "./workspace-ids.ts";
import { landNewFiles } from "./workspace-landing.ts";
import { refuse } from "./workspace-refusal.ts";
import type { WriteScope } from "./workspace-store.ts";

interface HeldParent extends ParentNode {
  readonly id: string;
  readonly title: string;
}

export interface ParentChild {
  readonly id: string;
  readonly kind: FileKind;
}

const heldParents = async (scope: WriteScope, also: string | null = null) => {
  const rows = await scope.tx
    .select({
      deletedAt: file.deletedAt,
      id: file.id,
      kind: file.kind,
      parentId: file.parentId,
      title: file.title,
    })
    .from(file)
    .where(
      and(
        eq(file.accountId, scope.accountId),
        or(inArray(file.kind, [...CONTAINER_KINDS]), also === null ? undefined : eq(file.id, also)),
      ),
    );

  return new Map<string, HeldParent>(rows.map((row) => [row.id, row]));
};

const liveParentOf = (held: ReadonlyMap<string, HeldParent>, parentId: string | null) =>
  parentId !== null && held.get(parentId)?.deletedAt === null ? parentId : null;

const folderNamed = (
  held: ReadonlyMap<string, HeldParent>,
  parentId: string | null,
  name: string,
) =>
  [...held.values()].find(
    (row) =>
      row.kind === "folder" &&
      row.deletedAt === null &&
      liveParentOf(held, row.parentId) === parentId &&
      titleKey(row.title) === titleKey(name),
  );

const folderAtPath = async (scope: WriteScope, held: Map<string, HeldParent>, path: string) => {
  let parentId: string | null = null;

  for (const written of folderPathNames(path)) {
    const name = written.slice(0, FOLDER_NAME_MAX).trim();

    const found = folderNamed(held, parentId, name);

    if (found === undefined) {
      const id = mintWorkspaceId(scope.now);

      const fields: WorkspaceFileFields = {
        ...noteFields({ parentId, savedAt: scope.now, title: name }),
        kind: "folder",
      };

      const [landed] = await landNewFiles(scope, [{ blocks: [], fields, id }]);

      if (landed === undefined || !landed.ok) {
        return refuse(landed?.refusal ?? { kind: "conflict" });
      }

      held.set(id, { deletedAt: null, id, kind: "folder", parentId, title: name });
      parentId = id;
    } else {
      parentId = found.id;
    }
  }

  return parentId;
};

/** The live folder at a path of names, or null where a name along it holds no folder. */
export const heldFolderAt = async (scope: WriteScope, path: string) => {
  const held = await heldParents(scope);
  let parentId: string | null = null;

  for (const written of folderPathNames(path)) {
    const found = folderNamed(held, parentId, written.slice(0, FOLDER_NAME_MAX).trim());

    if (found === undefined) {
      return null;
    }

    parentId = found.id;
  }

  return parentId;
};

export const parentOfTarget = async (
  scope: WriteScope,
  target: ParentTarget | undefined,
  children: readonly ParentChild[],
) => {
  if (target === undefined || target === null) {
    return target;
  }

  const held = await heldParents(scope, "id" in target ? target.id : null);
  const parentId = "id" in target ? target.id : await folderAtPath(scope, held, target.path);
  const reader = { file: (id: string) => held.get(id) ?? null };

  for (const child of children) {
    const refusal = parentRefusal(reader, child, parentId);

    if (refusal !== null) {
      return refuse({ kind: refusal });
    }
  }

  return parentId;
};

export const sweepParent = async (
  scope: WriteScope,
  target: ParentTarget | undefined,
  ids: readonly string[],
) => {
  const parentId = await parentOfTarget(scope, target, []);

  if (parentId === undefined || parentId === null) {
    return { ids, parentId };
  }

  const held = await heldParents(scope, parentId);

  if (held.get(parentId)?.kind !== "folder") {
    return refuse({ kind: "conflict" });
  }

  const above = lineOf({ file: (id) => held.get(id) ?? null }, parentId);

  return { ids: ids.filter((id) => !above.has(id)), parentId };
};

export const containersUnder = async (scope: WriteScope, ids: readonly string[]) => {
  const containers = await scope.tx
    .select({ id: file.id, parentId: file.parentId })
    .from(file)
    .where(
      and(
        eq(file.accountId, scope.accountId),
        isNull(file.deletedAt),
        inArray(file.kind, [...CONTAINER_KINDS]),
      ),
    );

  const children = new Map<string | null, string[]>();

  for (const { id, parentId } of containers) {
    const siblings = children.get(parentId) ?? [];
    siblings.push(id);
    children.set(parentId, siblings);
  }

  const found = new Set(ids);

  for (const id of found) {
    for (const child of children.get(id) ?? []) {
      found.add(child);
    }
  }

  return [...found];
};
