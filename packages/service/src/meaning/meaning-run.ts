import { db } from "@repo/db/drizzle-client";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { file, fileMeaning, fileSearch } from "@repo/db/workspace-schema";
import { and, eq, isNull, ne, notInArray, or, sql } from "drizzle-orm";
import { z } from "zod";

import { aiReadingOn } from "../workspace/ai-reading.ts";
import type { JobRun } from "../workspace/job-queue.ts";
import { askMeaning, meaningJobSchema } from "../workspace/meaning-job.ts";
import type { MeaningJob } from "../workspace/meaning-job.ts";
import type { WorkspaceWriter } from "../workspace/workspace-store.ts";
import { writeWorkspace } from "../workspace/workspace-store.ts";
import { anyOf } from "../workspace/set-sql.ts";
import { embedTexts, MEANING_TEXT_MAX } from "./embedder.ts";

const BATCH = 64;

const meaningText = sql<string>`left(${fileSearch.text}, ${MEANING_TEXT_MAX})`;

const textSha = sql<string>`encode(sha256(convert_to(${meaningText}, 'UTF8')), 'hex')`;

const unread = async (executor: DbExecutor, accountId: string) =>
  await executor
    .select({ id: fileSearch.fileId, sha: textSha, text: meaningText })
    .from(fileSearch)
    .innerJoin(file, and(eq(file.accountId, fileSearch.accountId), eq(file.id, fileSearch.fileId)))
    .leftJoin(
      fileMeaning,
      and(
        eq(fileMeaning.accountId, fileSearch.accountId),
        eq(fileMeaning.fileId, fileSearch.fileId),
      ),
    )
    .where(
      and(
        eq(fileSearch.accountId, accountId),
        isNull(file.deletedAt),
        notInArray(file.kind, ["folder"]),
        sql`btrim(${fileSearch.text}) <> ''`,
        or(isNull(fileMeaning.textSha), ne(fileMeaning.textSha, textSha)),
      ),
    )
    .limit(BATCH);

interface Read {
  readonly id: string;
  readonly sha: string;
  readonly embedding: number[];
}

const keep = async (writer: WorkspaceWriter, read: readonly Read[], more: boolean) =>
  await writeWorkspace(writer, { answer: z.number(), opId: undefined }, async (scope) => {
    const live = await scope.tx
      .select({ id: file.id })
      .from(file)
      .where(
        and(
          eq(file.accountId, scope.accountId),
          anyOf(
            file.id,
            read.map(({ id }) => id),
          ),
        ),
      );

    const held = new Set(live.map(({ id }) => id));
    const rows = read.filter(({ id }) => held.has(id));

    if (rows.length > 0) {
      await scope.tx
        .insert(fileMeaning)
        .values(
          rows.map(({ embedding, id, sha }) => ({
            accountId: scope.accountId,
            embedding,
            fileId: id,
            textSha: sha,
          })),
        )
        .onConflictDoUpdate({
          set: { embedding: sql`excluded.embedding`, textSha: sql`excluded.text_sha` },
          target: [fileMeaning.accountId, fileMeaning.fileId],
        });
    }

    if (more) {
      await askMeaning(scope, 0);
    }

    return rows.length;
  });

export const MEANING_RUN = {
  payload: meaningJobSchema,
  run: async (_job, { accountId }) => {
    if (!(await aiReadingOn(db, accountId))) {
      return "done";
    }

    const due = await unread(db, accountId);

    if (due.length === 0) {
      return "done";
    }

    let embeddings: (number[] | null)[];

    try {
      embeddings = await embedTexts(due.map(({ text }) => text));
    } catch (error) {
      console.warn({ error: String(error), event: "meaning-unread" });

      return "retry";
    }

    const read = due.flatMap(({ id, sha }, at) => {
      const embedding = embeddings[at] ?? null;

      if (embedding === null) {
        console.warn({ event: "meaning-refused", fileId: id });

        return [];
      }

      return [{ embedding, id, sha }];
    });

    const writer = { accountId, actor: { kind: "fill" } } satisfies WorkspaceWriter;
    const kept = await keep(writer, read, due.length === BATCH && read.length > 0);

    return !kept.ok && kept.refusal.kind === "busy" ? "retry" : "done";
  },
  tries: { kind: "until-done" },
} satisfies JobRun<MeaningJob>;
