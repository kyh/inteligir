import { lineOf, parentRefusal } from "@repo/contract/workspace/workspace-rules";
import type { ParentNode, ParentTarget } from "@repo/contract/workspace/workspace-rules";
import { titleKey } from "@repo/contract/workspace/derive-file";
import { noteFields } from "@repo/contract/workspace/file-makes";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { FOLDER_NAME_MAX, folderPathNames } from "@repo/contract/workspace/workspace-wire";
import { file } from "@repo/db/workspace-schema";
import { and, eq, ne, or } from "drizzle-orm";

import { mintWorkspaceId } from "./workspace-ids.ts";
import { writeNewFiles } from "./file-writes.ts";
import { refuse } from "./workspace-refusal.ts";
import { anyOf } from "./set-sql.ts";
import type { WriteScope } from "./workspace-store.ts";

interface HeldParent extends ParentNode {
  readonly id: string;
  readonly title: string;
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
        or(eq(file.kind, "folder"), also === null ? undefined : eq(file.id, also)),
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

      const [made] = await writeNewFiles(scope, [{ blocks: [], fields, id }]);

      if (made === undefined || !made.ok) {
        return refuse(made?.refusal ?? { kind: "conflict" });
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
  children: readonly string[],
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

/**
 * The files named and, with a folder, everything inside it in the same state: what is live in a live
 * folder, or what the same write deleted with a deleted one. A folder comes before what it holds, and
 * one in `except` is passed over with what it holds.
 */
export const withContents = async (
  scope: WriteScope,
  ids: readonly string[],
  except: readonly string[] = [],
) => {
  const rows = await scope.tx
    .select({ deletedAt: file.deletedAt, id: file.id, parentId: file.parentId })
    .from(file)
    .where(and(eq(file.accountId, scope.accountId), eq(file.kind, "folder")));

  const folders = new Map(rows.map((row) => [row.id, row]));
  const inside = new Map<string, string[]>();
  const kept = new Set(except);

  for (const { deletedAt, id, parentId } of rows) {
    if (!kept.has(id) && parentId !== null && folders.get(parentId)?.deletedAt === deletedAt) {
      inside.set(parentId, [...(inside.get(parentId) ?? []), id]);
    }
  }

  const found = new Set(ids);

  for (const id of found) {
    for (const child of inside.get(id) ?? []) {
      found.add(child);
    }
  }

  const parents = [...found].filter((id) => folders.has(id));

  if (parents.length === 0) {
    return [...found];
  }

  const held = await scope.tx
    .select({ deletedAt: file.deletedAt, id: file.id, parentId: file.parentId })
    .from(file)
    .where(
      and(
        eq(file.accountId, scope.accountId),
        ne(file.kind, "folder"),
        anyOf(file.parentId, parents),
      ),
    );

  for (const { deletedAt, id, parentId } of held) {
    if (!kept.has(id) && parentId !== null && deletedAt === folders.get(parentId)?.deletedAt) {
      found.add(id);
    }
  }

  return [...found];
};
