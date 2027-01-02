import type { WorkflowGraph } from "@repo/contract/workflows/workflow-graph";
import { triggerOf, workflowGraphSchema } from "@repo/contract/workflows/workflow-graph";
import { getVaultDb } from "@repo/db/drizzle-client";
import {
  event,
  workflow,
  workflowChange,
  workflowRun,
  workflowRunStep,
} from "@repo/db/drizzle-schema-vault";
import { and, count, desc, eq, gt, inArray, lt, sql } from "drizzle-orm";
import { start } from "workflow/api";
import { HookConflictError } from "workflow/errors";

import type { NewEvent } from "../events/event-log.ts";
import { errorFields } from "../log.ts";
import { runWorkflow } from "./run-workflow.ts";
import { stopWorkflow } from "./workflow-store.ts";

const MINUTE_MS = 60_000;

const DAY_MS = 86_400_000;

/** How long an event is kept, and what workflows did with it. */
export const KEPT_MS = 30 * DAY_MS;

const LATE_MS = 10 * MINUTE_MS;

const LOST_MS = 60 * MINUTE_MS;

const RUNS_A_DAY = 200;

const TOO_MANY = `It was turned off after ${String(RUNS_A_DAY)} runs in a day. Look at what starts it, then turn it on again.`;

// WARNING: the event's own insert comes before this one in their batch, so the last event is that one.
const LAST_EVENT = sql<number>`(select max(${event.position}) from ${event})`;

const newRun = (
  userId: string,
  {
    eventPosition,
    graph,
    isTrial,
    workflowId,
  }: {
    eventPosition: number | typeof LAST_EVENT;
    graph: WorkflowGraph;
    isTrial: boolean;
    workflowId: string;
  },
) => {
  const id = crypto.randomUUID();

  return {
    id,
    insert: getVaultDb(userId).insert(workflowRun).values({
      createdAt: new Date(),
      eventPosition,
      graph,
      id,
      isTrial,
      state: "waiting",
      workflowId,
    }),
  };
};

const ranToday = async (userId: string, workflowId: string) => {
  const [today] = await getVaultDb(userId)
    .select({ runs: count() })
    .from(workflowRun)
    .where(
      and(
        eq(workflowRun.workflowId, workflowId),
        eq(workflowRun.isTrial, false),
        gt(workflowRun.createdAt, new Date(Date.now() - DAY_MS)),
      ),
    );

  return today?.runs ?? 0;
};

const isWaitingFor = (graph: WorkflowGraph, { origin = null, source }: NewEvent) => {
  const trigger = triggerOf(graph);

  return trigger.source === source && (trigger.origin === null || trigger.origin === origin);
};

/**
 * A run for each workflow that waits for an event like this one, to be kept in the event's own batch
 * after it. A workflow that ran too often today is turned off instead.
 */
export const runsFor = async (userId: string, happened: NewEvent) => {
  const on = await getVaultDb(userId)
    .select({ graph: workflow.graph, id: workflow.id })
    .from(workflow)
    .where(eq(workflow.isOn, true));

  const runs: ReturnType<typeof newRun>[] = [];

  for (const row of on) {
    const graph = workflowGraphSchema.parse(row.graph);

    if (!isWaitingFor(graph, happened)) {
      continue;
    }

    // oxlint-disable-next-line no-await-in-loop -- a person has a few workflows that wait for the same
    if ((await ranToday(userId, row.id)) >= RUNS_A_DAY) {
      // oxlint-disable-next-line no-await-in-loop -- the same
      await stopWorkflow(userId, row.id, TOO_MANY);
    } else {
      runs.push(
        newRun(userId, { eventPosition: LAST_EVENT, graph, isTrial: false, workflowId: row.id }),
      );
    }
  }

  return runs;
};

const startRun = async (userId: string, runId: string) => {
  try {
    // WARNING: Vercel keeps a log of what this is given, so it gets ids alone and never a note's words.
    await start(runWorkflow, [userId, runId], { hook: { token: `workflow-run:${runId}` } });
  } catch (error) {
    // WARNING: one that didn't start stays `waiting`, and the schedule's next look starts it again.
    if (!HookConflictError.is(error)) {
      console.error({ event: "workflow-not-started", ...errorFields(error) });
    }
  }
};

/** Hands runs to Vercel Workflows, which takes each once however often it is asked. */
export const startRuns = async (userId: string, runIds: readonly string[]) => {
  await Promise.all(
    runIds.map(async (runId) => {
      await startRun(userId, runId);
    }),
  );
};

/** Takes the last event a workflow would have started with through it, as a trial. False without one. */
export const tryWorkflow = async (
  userId: string,
  { graph, id }: { graph: WorkflowGraph; id: string },
) => {
  const db = getVaultDb(userId);
  const { origin, source } = triggerOf(graph);

  const [last] = await db
    .select({ position: event.position })
    .from(event)
    .where(and(eq(event.source, source), origin === null ? undefined : eq(event.origin, origin)))
    .orderBy(desc(event.position))
    .limit(1);

  if (last === undefined) {
    return false;
  }

  const run = newRun(userId, {
    eventPosition: last.position,
    graph,
    isTrial: true,
    workflowId: id,
  });

  await run.insert;
  await startRuns(userId, [run.id]);

  return true;
};

const LOST = "This site stopped before the run was done.";

/** Starts what didn't start, ends what was lost on the way, and forgets what is a month old. */
export const tidyRuns = async (userId: string) => {
  const db = getVaultDb(userId);
  const now = Date.now();
  const old = new Date(now - KEPT_MS);

  const late = await db
    .select({ id: workflowRun.id })
    .from(workflowRun)
    .where(
      and(eq(workflowRun.state, "waiting"), lt(workflowRun.createdAt, new Date(now - LATE_MS))),
    );

  const oldRuns = db
    .select({ id: workflowRun.id })
    .from(workflowRun)
    .where(lt(workflowRun.createdAt, old));

  await db.batch([
    db
      .update(workflowRun)
      .set({ endedAt: new Date(now), problem: LOST, state: "failed" })
      .where(
        and(eq(workflowRun.state, "running"), lt(workflowRun.createdAt, new Date(now - LOST_MS))),
      ),
    db.delete(workflowChange).where(inArray(workflowChange.runId, oldRuns)),
    db.delete(workflowRunStep).where(inArray(workflowRunStep.runId, oldRuns)),
    db.delete(workflowRun).where(lt(workflowRun.createdAt, old)),
    db.delete(event).where(lt(event.happenedAt, old)),
  ]);

  await startRuns(
    userId,
    late.map(({ id }) => id),
  );
};
