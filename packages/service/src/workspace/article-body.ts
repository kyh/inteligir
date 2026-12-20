import { articleFields } from "@repo/contract/workspace/file-makes";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { file } from "@repo/db/workspace-schema";
import { and, asc, eq, isNull } from "drizzle-orm";

import { mintWorkspaceId } from "./workspace-ids.ts";
import { landNew } from "./workspace-files.ts";
import { landFile } from "./workspace-landing.ts";
import { readFileWhole } from "./workspace-rows.ts";
import type { WriteScope } from "./workspace-store.ts";

export const withArticle = (blocks: readonly BodyBlock[], article: readonly WorkspaceBlock[]) => {
  const at = blocks.findIndex(({ section }) => section === "article");
  const kept = blocks.filter(({ section }) => section === "note");

  const before = blocks
    .slice(0, at === -1 ? blocks.length : at)
    .filter(({ section }) => section === "note").length;

  return [
    ...kept.slice(0, before),
    ...article.map((block) => ({ block, section: "article" }) satisfies BodyBlock),
    ...kept.slice(before),
  ] satisfies BodyBlock[];
};

export const heldArticleId = async (db: DbExecutor, accountId: string, ownerId: string) => {
  const [held] = await db
    .select({ id: file.id })
    .from(file)
    .where(
      and(
        eq(file.accountId, accountId),
        eq(file.ownerId, ownerId),
        eq(file.kind, "md"),
        isNull(file.deletedAt),
      ),
    )
    .orderBy(asc(file.savedAt), asc(file.id))
    .limit(1);

  return held?.id ?? null;
};

/** Lays a saved page's article into the note it owns, making that note the first time. */
export const keepArticle = async (
  scope: WriteScope,
  ownerId: string,
  article: readonly WorkspaceBlock[],
) => {
  if (article.length === 0) {
    return;
  }

  const blocks = article.map((block) => ({ block, section: "note" }) satisfies BodyBlock);
  const heldId = await heldArticleId(scope.tx, scope.accountId, ownerId);
  const whole = heldId === null ? null : await readFileWhole(scope.tx, scope.accountId, heldId);

  if (heldId === null || whole === null) {
    await landNew(scope, {
      blocks,
      fields: articleFields({ ownerId, savedAt: scope.now }),
      id: mintWorkspaceId(scope.now),
    });

    return;
  }

  await landFile(scope, {
    before: whole.file,
    body: blocks,
    fields: whole.file.fields,
    fileId: heldId,
  });
};
