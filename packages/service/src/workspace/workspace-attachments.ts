import { attachmentRefusal } from "@repo/contract/workspace/workspace-rules";
import type { FileKind } from "@repo/contract/files/file-kind";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { file } from "@repo/db/workspace-schema";
import { and, asc, eq, isNull } from "drizzle-orm";

import { refuse } from "./workspace-refusal.ts";
import { readFile } from "./workspace-rows.ts";
import { anyOf } from "./set-sql.ts";
import type { WriteScope } from "./workspace-store.ts";

// An attachment moves, deletes, restores and purges with the file that owns it, so every bulk
// verb widens its ids to the attachments of the files it names.
export const withAttachments = async (
  db: DbExecutor,
  accountId: string,
  ids: readonly string[],
) => {
  if (ids.length === 0) {
    return [];
  }

  const owned = await db
    .select({ id: file.id })
    .from(file)
    .where(and(eq(file.accountId, accountId), anyOf(file.ownerId, ids)));

  return [...new Set([...ids, ...owned.map(({ id }) => id)])];
};

export const ownerFor = async (
  scope: WriteScope,
  child: {
    readonly id: string;
    readonly kind: FileKind;
    readonly ownerId?: string | null | undefined;
    readonly parentId: string | null;
  },
) => {
  const ownerId = child.ownerId ?? null;

  if (ownerId === null) {
    return null;
  }

  const owner = await readFile(scope.tx, scope.accountId, ownerId);

  const refusal = attachmentRefusal(
    owner === null ? null : { id: owner.id, ...owner.fields },
    child,
  );

  return refusal === null ? ownerId : refuse({ kind: refusal });
};

export const liveAttachmentsOf = async (db: DbExecutor, accountId: string, ownerId: string) =>
  await db
    .select({
      id: file.id,
      kind: file.kind,
      originalName: file.originalName,
      originalSha: file.originalSha,
      title: file.title,
    })
    .from(file)
    .where(and(eq(file.accountId, accountId), eq(file.ownerId, ownerId), isNull(file.deletedAt)))
    .orderBy(asc(file.savedAt), asc(file.id));
