import { fileBody, fileVersion } from "@repo/db/workspace-schema";
import { and, desc, eq, notInArray } from "drizzle-orm";

import type { StoredFile } from "./workspace-rows.ts";
import type { WriteScope } from "./workspace-store.ts";

export const VERSION_GAP_MS = 10 * 60 * 1000;
const VERSIONS_KEPT = 100;

export const ofFile = (accountId: string, fileId: string) =>
  and(eq(fileVersion.accountId, accountId), eq(fileVersion.fileId, fileId));

/**
 * Keeps the body a write is about to replace, as it stood at the file's last change, unless a
 * version within the last ten minutes of that already stands.
 */
export const keepVersion = async (scope: WriteScope, before: StoredFile, always = false) => {
  const { accountId, tx } = scope;

  const [latest] = await tx
    .select({ savedAt: fileVersion.savedAt })
    .from(fileVersion)
    .where(ofFile(accountId, before.id))
    .orderBy(desc(fileVersion.savedAt))
    .limit(1);

  if (!always && latest !== undefined && before.updatedAt - latest.savedAt < VERSION_GAP_MS) {
    return;
  }

  const [held] = await tx
    .select({ blocks: fileBody.blocks })
    .from(fileBody)
    .where(and(eq(fileBody.accountId, accountId), eq(fileBody.fileId, before.id)));

  if (held === undefined || held.blocks.length === 0) {
    return;
  }

  await tx
    .insert(fileVersion)
    .values({
      accountId,
      blocks: held.blocks,
      fileId: before.id,
      savedAt: before.updatedAt,
      words: before.card.words,
    })
    .onConflictDoNothing();

  const kept = tx
    .select({ savedAt: fileVersion.savedAt })
    .from(fileVersion)
    .where(ofFile(accountId, before.id))
    .orderBy(desc(fileVersion.savedAt))
    .limit(VERSIONS_KEPT);

  await tx
    .delete(fileVersion)
    .where(and(ofFile(accountId, before.id), notInArray(fileVersion.savedAt, kept)));
};
