import type { DbExecutor } from "@repo/db/drizzle-client";
import { fileVersion } from "@repo/db/workspace-schema";
import { and, desc, eq } from "drizzle-orm";

import { keepVersion, ofFile } from "./file-versions.ts";
import { refuse } from "./workspace-refusal.ts";
import { landFile } from "./workspace-landing.ts";
import { readFile } from "./workspace-rows.ts";
import type { WriteScope } from "./workspace-store.ts";

export const listVersions = async (db: DbExecutor, accountId: string, fileId: string) =>
  await db
    .select({ savedAt: fileVersion.savedAt, words: fileVersion.words })
    .from(fileVersion)
    .where(ofFile(accountId, fileId))
    .orderBy(desc(fileVersion.savedAt));

export const readVersion = async (
  db: DbExecutor,
  accountId: string,
  fileId: string,
  savedAt: number,
) => {
  const [row] = await db
    .select({ blocks: fileVersion.blocks })
    .from(fileVersion)
    .where(and(ofFile(accountId, fileId), eq(fileVersion.savedAt, savedAt)));

  return row?.blocks ?? null;
};

/** Puts a version's body back. What stood before it is kept as a version first, like any write. */
export const restoreVersion = async (scope: WriteScope, fileId: string, savedAt: number) => {
  const before = await readFile(scope.tx, scope.accountId, fileId);
  const blocks = await readVersion(scope.tx, scope.accountId, fileId, savedAt);

  if (before === null || blocks === null) {
    return refuse({ kind: "not-found" });
  }

  await keepVersion(scope, before, true);

  return await landFile(scope, { before, body: blocks, fields: before.fields, fileId });
};
