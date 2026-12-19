import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { workspaceFileFieldsSchema } from "@repo/contract/workspace/workspace-file";
import { agentThread } from "@repo/db/agent-schema";
import { changeSet, changeSetBody, changeSetFile, fileBody } from "@repo/db/workspace-schema";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import { holdSetFiles, releaseSetFiles } from "./file-names.ts";
import { inverseOpSchema } from "./inverse-ops.ts";
import type { InverseOp } from "./inverse-ops.ts";
import type { WriteScope } from "./workspace-store.ts";
import { nextEntry } from "./revert-change.ts";
import type { SetEntry } from "./revert-change.ts";
import { anyOf } from "./set-sql.ts";

const entryRowSchema = z.union([
  z
    .object({ inverse: z.null(), made: workspaceFileFieldsSchema })
    .transform(({ made }) => ({ fields: made, kind: "made" }) satisfies SetEntry),
  z
    .object({ inverse: z.array(inverseOpSchema), made: z.null() })
    .transform(({ inverse }) => ({ inverse, kind: "changed" }) satisfies SetEntry),
]);

export const ENTRY_COLUMNS = {
  inverse: changeSetFile.inverse,
  fileId: changeSetFile.fileId,
  made: changeSetFile.made,
};

export const entryOf = (row: { readonly inverse: unknown; readonly made: unknown }) =>
  entryRowSchema.parse(row);

const rowOf = (entry: SetEntry) =>
  entry.kind === "made"
    ? { inverse: null, made: entry.fields }
    : { inverse: [...entry.inverse], made: null };

const opFilesOf = (ops: readonly InverseOp[]) =>
  ops.flatMap((op) =>
    op.op === "set" && (op.field === "originalSha" || op.field === "coverSha")
      ? (z.string().safeParse(op.value).data ?? [])
      : [],
  );

export const recordLanding = async (
  scope: WriteScope,
  setId: string,
  landing: {
    readonly fileId: string;
    readonly before: WorkspaceFileFields | null;
    readonly after: WorkspaceFileFields;
    readonly bodyFiles: readonly string[];
  },
) => {
  const { accountId, now, tx } = scope;
  const { after, before, bodyFiles, fileId } = landing;

  const [row] = await tx
    .select(ENTRY_COLUMNS)
    .from(changeSetFile)
    .where(
      and(
        eq(changeSetFile.accountId, accountId),
        eq(changeSetFile.changeSetId, setId),
        eq(changeSetFile.fileId, fileId),
      ),
    );

  const entry = nextEntry(row === undefined ? null : entryOf(row), before, after);
  await tx
    .insert(changeSetFile)
    .values({ accountId, changeSetId: setId, fileId, ...rowOf(entry) })
    .onConflictDoUpdate({
      set: rowOf(entry),
      target: [changeSetFile.accountId, changeSetFile.changeSetId, changeSetFile.fileId],
    });
  const files = [...(entry.kind === "changed" ? opFilesOf(entry.inverse) : []), ...bodyFiles];
  await holdSetFiles(tx, { accountId, changeSetId: setId, fileId }, files, now);
};

export const recordBody = async (
  scope: WriteScope,
  setId: string,
  body: { readonly fileId: string; readonly made: boolean; readonly versionAfter: number },
) => {
  const { accountId, tx } = scope;
  const { fileId, made, versionAfter } = body;

  const keep = {
    set: { versionAfter },
    target: [changeSetBody.accountId, changeSetBody.changeSetId, changeSetBody.fileId],
  };

  if (made) {
    await tx
      .insert(changeSetBody)
      .values({
        accountId,
        blocksBefore: [],
        changeSetId: setId,
        fileId,
        versionAfter,
        versionBefore: 0,
      })
      .onConflictDoUpdate(keep);

    return;
  }

  await tx
    .insert(changeSetBody)
    .select(
      tx
        .select({
          accountId: fileBody.accountId,
          blocksBefore: fileBody.blocks,
          changeSetId: sql<string>`${setId}`.as("change_set_id"),
          fileId: fileBody.fileId,
          versionAfter: sql<number>`${versionAfter}::int`.as("version_after"),
          versionBefore: fileBody.version,
        })
        .from(fileBody)
        .where(and(eq(fileBody.accountId, accountId), eq(fileBody.fileId, fileId))),
    )
    .onConflictDoUpdate(keep);
};

/** A machine's write is no person's change, so Undo of the turn that made the file still takes it back. */
export const foldIntoMade = async (
  scope: WriteScope,
  reading: {
    readonly fileId: string;
    readonly before: WorkspaceFileFields;
    readonly after: WorkspaceFileFields;
    readonly versionBefore: number;
    readonly versionAfter: number;
  },
) => {
  const { accountId, tx } = scope;
  const { after, before, fileId, versionAfter, versionBefore } = reading;

  const folded = await tx
    .update(changeSetFile)
    .set({ made: after })
    .where(
      and(
        eq(changeSetFile.accountId, accountId),
        eq(changeSetFile.fileId, fileId),
        eq(changeSetFile.made, before),
      ),
    )
    .returning({ changeSetId: changeSetFile.changeSetId });

  if (folded.length === 0 || versionAfter === versionBefore) {
    return;
  }

  await tx
    .update(changeSetBody)
    .set({ versionAfter })
    .where(
      and(
        eq(changeSetBody.accountId, accountId),
        eq(changeSetBody.fileId, fileId),
        eq(changeSetBody.versionAfter, versionBefore),
        anyOf(
          changeSetBody.changeSetId,
          folded.map(({ changeSetId }) => changeSetId),
        ),
      ),
    );
};

/** Undo landing a body back to `restored` is no person's write, so a set that left the body there still takes it back. */
export const carryBodyVersion = async (scope: WriteScope, fileId: string, restored: number) => {
  const { accountId, tx } = scope;
  await tx
    .update(changeSetBody)
    .set({
      versionAfter: sql<number>`(${tx
        .select({ version: fileBody.version })
        .from(fileBody)
        .where(and(eq(fileBody.accountId, accountId), eq(fileBody.fileId, fileId)))})`,
    })
    .where(
      and(
        eq(changeSetBody.accountId, accountId),
        eq(changeSetBody.fileId, fileId),
        eq(changeSetBody.versionAfter, restored),
      ),
    );
};

export const stampEntryThreads = async (
  scope: WriteScope,
  fileIds: readonly string[],
  seq: number,
) => {
  const { accountId, tx } = scope;
  await tx
    .update(agentThread)
    .set({ seq })
    .where(
      and(
        eq(agentThread.accountId, accountId),
        isNull(agentThread.deletedAt),
        inArray(
          agentThread.id,
          tx
            .selectDistinct({ id: changeSet.threadId })
            .from(changeSet)
            .innerJoin(
              changeSetFile,
              and(
                eq(changeSetFile.accountId, changeSet.accountId),
                eq(changeSetFile.changeSetId, changeSet.id),
              ),
            )
            .where(and(eq(changeSet.accountId, accountId), anyOf(changeSetFile.fileId, fileIds))),
        ),
      ),
    );
};

export const dropEntries = async (
  scope: WriteScope,
  entries: readonly { readonly changeSetId: string; readonly fileIds: readonly string[] }[],
) => {
  const { accountId, now, tx } = scope;

  for (const { changeSetId, fileIds } of entries) {
    if (fileIds.length > 0) {
      await releaseSetFiles(tx, { accountId, changeSetId }, fileIds, now);

      const entryIs = (table: typeof changeSetFile | typeof changeSetBody) =>
        and(
          eq(table.accountId, accountId),
          eq(table.changeSetId, changeSetId),
          anyOf(table.fileId, fileIds),
        );

      await tx.delete(changeSetFile).where(entryIs(changeSetFile));
      await tx.delete(changeSetBody).where(entryIs(changeSetBody));
    }
  }
};
