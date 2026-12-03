import type { JsonValue } from "@repo/contract/library/canonical-json";
import { ROUTINES_MAX, routineWhenSchema } from "@repo/contract/library/routines";
import type { RoutineInput, RoutineRow, RoutineRun } from "@repo/contract/library/routines";
import { agentRoutine, agentRoutineRun } from "@repo/db/agent-schema";
import { db } from "@repo/db/drizzle-client";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { recordState } from "../library/change-set-state.ts";
import type { SetState } from "../library/change-set-state.ts";
import { mintLibraryId } from "../library/library-ids.ts";
import { refuse } from "../library/library-refusal.ts";
import type { WriteScope } from "../library/library-store.ts";
import { nextRunAfter } from "./routine-schedule.ts";

export type RoutineRecord = typeof agentRoutine.$inferSelect;

type RunRecord = typeof agentRoutineRun.$inferSelect;

export const removedSchema = z.object({ removed: z.boolean() });

const runOf = (run: RunRecord) =>
  ({
    at: run.at,
    error: run.error,
    status: run.status,
    threadId: run.threadId,
    trigger: run.trigger,
  }) satisfies RoutineRun;

const rowOf = (routine: RoutineRecord, lastRun: RunRecord | null) =>
  ({
    createdAt: routine.createdAt,
    id: routine.id,
    instruction: routine.instruction,
    lastRun: lastRun === null ? null : runOf(lastRun),
    name: routine.name,
    nextRunAt: routine.nextRunAt,
    paused: routine.paused,
    timeZone: routine.timeZone,
    updatedAt: routine.updatedAt,
    when: routineWhenSchema.parse(routine.when),
  }) satisfies RoutineRow;

const routineIs = (accountId: string, id: string) =>
  and(eq(agentRoutine.accountId, accountId), eq(agentRoutine.id, id));

export const routineOf = async (accountId: string, id: string, executor: DbExecutor = db) => {
  const [row] = await executor.select().from(agentRoutine).where(routineIs(accountId, id));

  return row ?? null;
};

const lastRunsOf = async (accountId: string, executor: DbExecutor) => {
  const runs = await executor
    .selectDistinctOn([agentRoutineRun.routineId])
    .from(agentRoutineRun)
    .where(eq(agentRoutineRun.accountId, accountId))
    .orderBy(agentRoutineRun.routineId, desc(agentRoutineRun.at));

  return new Map(runs.map((run) => [run.routineId, run]));
};

const answerOf = async (routine: RoutineRecord, executor: DbExecutor) => {
  const [lastRun] = await executor
    .select()
    .from(agentRoutineRun)
    .where(
      and(
        eq(agentRoutineRun.accountId, routine.accountId),
        eq(agentRoutineRun.routineId, routine.id),
      ),
    )
    .orderBy(desc(agentRoutineRun.at))
    .limit(1);

  return rowOf(routine, lastRun ?? null);
};

export const listRoutines = async (accountId: string) =>
  await db.transaction(
    async (tx) => {
      const routines = await tx
        .select()
        .from(agentRoutine)
        .where(eq(agentRoutine.accountId, accountId))
        .orderBy(asc(agentRoutine.createdAt), asc(agentRoutine.id));

      const lastRuns = await lastRunsOf(accountId, tx);

      return {
        routines: routines.map((routine) => rowOf(routine, lastRuns.get(routine.id) ?? null)),
      };
    },
    { accessMode: "read only", isolationLevel: "repeatable read" },
  );

export const listRoutineRuns = async (accountId: string, id: string, limit: number) => {
  const runs = await db
    .select()
    .from(agentRoutineRun)
    .where(and(eq(agentRoutineRun.accountId, accountId), eq(agentRoutineRun.routineId, id)))
    .orderBy(desc(agentRoutineRun.at))
    .limit(limit);

  return { runs: runs.map(runOf) };
};

const scheduledNext = (
  input: Pick<RoutineInput, "timeZone" | "when">,
  paused: boolean,
  now: number,
) => (paused ? null : nextRunAfter(input.when, input.timeZone, now));

export const ROUTINE_STATE = "routine";

const keptRoutineSchema = z
  .object({
    createdAt: z.number(),
    instruction: z.string(),
    name: z.string(),
    paused: z.boolean(),
    timeZone: z.string(),
    when: routineWhenSchema,
  })
  .nullable();

const keptOf = (routine: RoutineRecord | null) =>
  routine === null
    ? null
    : z.json().parse({
        createdAt: routine.createdAt,
        instruction: routine.instruction,
        name: routine.name,
        paused: routine.paused,
        timeZone: routine.timeZone,
        when: routine.when,
      });

const keepRoutine = async (
  scope: WriteScope,
  id: string,
  before: RoutineRecord | null,
  after: RoutineRecord | null,
) => {
  await recordState(scope, `${ROUTINE_STATE}:${id}`, {
    after: keptOf(after),
    before: keptOf(before),
  });
};

const routineIdOf = (key: string) => key.slice(ROUTINE_STATE.length + 1);

const putRoutine = async (scope: WriteScope, id: string, value: JsonValue) => {
  const { accountId, now, tx } = scope;
  const kept = keptRoutineSchema.parse(value);

  if (kept === null) {
    await tx.delete(agentRoutine).where(routineIs(accountId, id));

    return;
  }

  const fields = {
    instruction: kept.instruction,
    name: kept.name,
    nextRunAt: scheduledNext(kept, kept.paused, now),
    paused: kept.paused,
    timeZone: kept.timeZone,
    updatedAt: now,
    when: kept.when,
  };

  await tx
    .insert(agentRoutine)
    .values({ accountId, createdAt: kept.createdAt, id, savesSeenThrough: now, ...fields })
    .onConflictDoUpdate({ set: fields, target: [agentRoutine.accountId, agentRoutine.id] });
};

export const routineState = {
  read: async (scope, key) => keptOf(await routineOf(scope.accountId, routineIdOf(key), scope.tx)),
  write: async (scope, key, value) => {
    await putRoutine(scope, routineIdOf(key), value);
  },
} satisfies SetState;

export const saveRoutine = async (scope: WriteScope, input: RoutineInput) => {
  const { accountId, now, tx } = scope;
  const id = input.id ?? mintLibraryId(now);
  const held = await routineOf(accountId, id, tx);

  if (held === null) {
    const [kept] = await tx
      .select({ n: count() })
      .from(agentRoutine)
      .where(eq(agentRoutine.accountId, accountId));

    if ((kept?.n ?? 0) >= ROUTINES_MAX) {
      refuse({ kind: "too-large" });
    }

    const [made] = await tx
      .insert(agentRoutine)
      .values({
        accountId,
        createdAt: now,
        id,
        instruction: input.instruction,
        name: input.name,
        nextRunAt: scheduledNext(input, false, now),
        paused: false,
        savesSeenThrough: now,
        timeZone: input.timeZone,
        updatedAt: now,
        when: input.when,
      })
      .returning();

    if (made === undefined) {
      return refuse({ kind: "conflict" });
    }

    await keepRoutine(scope, id, null, made);

    return await answerOf(made, tx);
  }

  const watchedSaves = routineWhenSchema.parse(held.when).kind === "newSaves";

  const [saved] = await tx
    .update(agentRoutine)
    .set({
      instruction: input.instruction,
      name: input.name,
      nextRunAt: scheduledNext(input, held.paused, now),
      savesSeenThrough: watchedSaves ? held.savesSeenThrough : now,
      timeZone: input.timeZone,
      updatedAt: now,
      when: input.when,
    })
    .where(routineIs(accountId, id))
    .returning();

  if (saved === undefined) {
    return refuse({ kind: "not-found" });
  }

  await keepRoutine(scope, id, held, saved);

  return await answerOf(saved, tx);
};

export const setRoutinePaused = async (scope: WriteScope, id: string, paused: boolean) => {
  const { accountId, now, tx } = scope;
  const held = (await routineOf(accountId, id, tx)) ?? refuse({ kind: "not-found" });

  if (held.paused === paused) {
    return await answerOf(held, tx);
  }

  const when = routineWhenSchema.parse(held.when);

  const [moved] = await tx
    .update(agentRoutine)
    .set({
      nextRunAt: scheduledNext({ timeZone: held.timeZone, when }, paused, now),
      paused,
      savesSeenThrough: paused ? held.savesSeenThrough : now,
      updatedAt: now,
    })
    .where(routineIs(accountId, id))
    .returning();

  if (moved === undefined) {
    return refuse({ kind: "not-found" });
  }

  await keepRoutine(scope, id, held, moved);

  return await answerOf(moved, tx);
};

export const removeRoutine = async (scope: WriteScope, id: string) => {
  const [removed] = await scope.tx
    .delete(agentRoutine)
    .where(routineIs(scope.accountId, id))
    .returning();

  if (removed !== undefined) {
    await keepRoutine(scope, id, removed, null);
  }

  return { removed: removed !== undefined } satisfies z.infer<typeof removedSchema>;
};

export const dueRoutines = async (now: number, limit: number) =>
  await db
    .select()
    .from(agentRoutine)
    .where(
      and(
        sql`not ${agentRoutine.paused}`,
        sql`${agentRoutine.nextRunAt} is not null`,
        sql`${agentRoutine.nextRunAt} <= ${now}`,
      ),
    )
    .orderBy(asc(agentRoutine.nextRunAt))
    .limit(limit);

export const savesRoutines = async (limit: number) =>
  await db
    .select()
    .from(agentRoutine)
    .where(and(sql`not ${agentRoutine.paused}`, sql`${agentRoutine.when}->>'kind' = 'newSaves'`))
    .orderBy(asc(agentRoutine.savesSeenThrough))
    .limit(limit);

export const claimScheduled = async (routine: RoutineRecord, now: number) => {
  const when = routineWhenSchema.parse(routine.when);
  const scheduledAt = routine.nextRunAt;

  if (scheduledAt === null) {
    return false;
  }

  const claimed = await db
    .update(agentRoutine)
    .set({ nextRunAt: nextRunAfter(when, routine.timeZone, now) })
    .where(
      and(
        routineIs(routine.accountId, routine.id),
        eq(agentRoutine.nextRunAt, scheduledAt),
        sql`not ${agentRoutine.paused}`,
      ),
    )
    .returning({ id: agentRoutine.id });

  return claimed.length > 0;
};

export const claimSaves = async (routine: RoutineRecord, through: number) => {
  const claimed = await db
    .update(agentRoutine)
    .set({ savesSeenThrough: through })
    .where(
      and(
        routineIs(routine.accountId, routine.id),
        eq(agentRoutine.savesSeenThrough, routine.savesSeenThrough),
        sql`not ${agentRoutine.paused}`,
      ),
    )
    .returning({ id: agentRoutine.id });

  return claimed.length > 0;
};

export const keepRun = async (
  routine: Pick<RoutineRecord, "accountId" | "id">,
  run: RoutineRun & { readonly id: string },
  kept: number,
) => {
  await db.transaction(async (tx) => {
    await tx
      .insert(agentRoutineRun)
      .values({
        accountId: routine.accountId,
        at: run.at,
        error: run.error,
        id: run.id,
        routineId: routine.id,
        status: run.status,
        threadId: run.threadId,
        trigger: run.trigger,
      })
      .onConflictDoNothing();

    const stale = tx
      .select({ id: agentRoutineRun.id })
      .from(agentRoutineRun)
      .where(
        and(
          eq(agentRoutineRun.accountId, routine.accountId),
          eq(agentRoutineRun.routineId, routine.id),
        ),
      )
      .orderBy(desc(agentRoutineRun.at), desc(agentRoutineRun.id))
      .offset(kept);

    await tx
      .delete(agentRoutineRun)
      .where(
        and(
          eq(agentRoutineRun.accountId, routine.accountId),
          sql`${agentRoutineRun.id} in ${stale}`,
        ),
      );
  });
};
