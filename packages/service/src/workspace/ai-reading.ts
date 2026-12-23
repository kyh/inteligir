import type { DbExecutor } from "@repo/db/drizzle-client";
import { file, workspaceState } from "@repo/db/workspace-schema";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";

import { recordState } from "./change-set-state.ts";
import type { SetState } from "./change-set-state.ts";
import { fileTextAsksOf, MODEL_READ_KINDS } from "./file-text-job.ts";
import { askMeaning } from "./meaning-job.ts";
import type { WriteScope } from "./workspace-store.ts";

export const AI_READING_STATE = "aiReading";

export const aiReadingSchema = z.object({ enabled: z.boolean() });

/** Whether models may read files and searches so search can match by meaning. The agent has its own switch. */
export const aiReadingOn = async (db: DbExecutor, accountId: string) => {
  const [row] = await db
    .select({ enabled: workspaceState.aiReading })
    .from(workspaceState)
    .where(eq(workspaceState.accountId, accountId));

  return row?.enabled ?? true;
};

// Files saved while it was off were passed over. A file that already has its text is passed over again.
const askUnread = async (scope: WriteScope) => {
  const rows = await scope.tx
    .select({
      deletedAt: file.deletedAt,
      id: file.id,
      kind: file.kind,
      originalSha: file.originalSha,
      reading: file.reading,
      url: file.url,
    })
    .from(file)
    .where(
      and(
        eq(file.accountId, scope.accountId),
        inArray(file.kind, [...MODEL_READ_KINDS]),
        isNull(file.deletedAt),
      ),
    );

  await scope.askJobs(
    rows.flatMap(({ id, ...fields }) => fileTextAsksOf({ before: null, fields, id })),
  );
  await askMeaning(scope, 0);
};

const writeAiReading = async (scope: WriteScope, enabled: boolean) => {
  const seq = await scope.seq();

  await scope.tx
    .update(workspaceState)
    .set({ aiReading: enabled, schemaSeq: seq })
    .where(eq(workspaceState.accountId, scope.accountId));

  if (enabled) {
    await askUnread(scope);
  }
};

export const setAiReading = async (scope: WriteScope, enabled: boolean) => {
  const before = await aiReadingOn(scope.tx, scope.accountId);

  if (before !== enabled) {
    await recordState(scope, AI_READING_STATE, { after: enabled, before });
    await writeAiReading(scope, enabled);
  }

  return { enabled } satisfies z.infer<typeof aiReadingSchema>;
};

/** Undo puts the switch back as it was before the change. */
export const aiReadingState = {
  read: async (scope) => await aiReadingOn(scope.tx, scope.accountId),
  write: async (scope, _key, value) => {
    await writeAiReading(scope, z.boolean().parse(value));
  },
} satisfies SetState;
