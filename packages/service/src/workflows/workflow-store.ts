import { unready, workflowGraphSchema, triggerOf } from "@repo/contract/workflows/workflow-graph";
import type { WorkflowGraph } from "@repo/contract/workflows/workflow-graph";
import { deedSchema } from "@repo/contract/workflows/workflows-schema";
import type {
  Workflow,
  WorkflowRun,
  WorkflowSummary,
} from "@repo/contract/workflows/workflows-schema";
import { getVaultDb } from "@repo/db/drizzle-client";
import {
  event,
  workflow,
  workflowChange,
  workflowRun,
  workflowRunStep,
} from "@repo/db/drizzle-schema-vault";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { RefusalError } from "../vault/refusal-error.ts";

const WORKFLOWS_MAX = 50;

const RUNS_SHOWN = 30;

/** Turns a workflow off, and says why to its owner. */
export const stopWorkflow = async (userId: string, id: string, problem: string) => {
  await getVaultDb(userId)
    .update(workflow)
    .set({ isOn: false, problem })
    .where(eq(workflow.id, id));
};

const lastRunOf = async (userId: string, workflowId: string) => {
  const [run] = await getVaultDb(userId)
    .select({ at: workflowRun.createdAt, state: workflowRun.state })
    .from(workflowRun)
    .where(eq(workflowRun.workflowId, workflowId))
    .orderBy(desc(workflowRun.createdAt))
    .limit(1);

  return run ?? null;
};

export const listWorkflows = async (userId: string) => {
  const rows = await getVaultDb(userId).select().from(workflow).orderBy(asc(workflow.createdAt));

  return await Promise.all(
    rows.map(
      async ({ graph, id, isOn, name, problem }) =>
        ({
          id,
          isOn,
          lastRun: await lastRunOf(userId, id),
          name,
          problem,
          trigger: triggerOf(workflowGraphSchema.parse(graph)),
        }) satisfies WorkflowSummary,
    ),
  );
};

/** One workflow of this person. Refuses an id they have none by. */
export const readWorkflow = async (userId: string, id: string) => {
  const [row] = await getVaultDb(userId).select().from(workflow).where(eq(workflow.id, id));

  if (row === undefined) {
    throw new RefusalError("This workflow is gone.");
  }

  const { graph, isOn, name, problem } = row;

  return { graph: workflowGraphSchema.parse(graph), id, isOn, name, problem } satisfies Workflow;
};

export const createWorkflow = async (
  userId: string,
  { graph, name }: { graph: WorkflowGraph; name: string },
) => {
  const db = getVaultDb(userId);

  if ((await db.$count(workflow)) >= WORKFLOWS_MAX) {
    throw new RefusalError(`You have ${String(WORKFLOWS_MAX)} workflows, which is the most.`);
  }

  const id = crypto.randomUUID();
  await db.insert(workflow).values({ createdAt: new Date(), graph, id, name });

  return id;
};

const refuseUnready = (graph: WorkflowGraph) => {
  const missing = unready(graph);

  if (missing !== null) {
    throw new RefusalError(missing);
  }
};

/** Saves a workflow. One that is on has to stay whole. */
export const saveWorkflow = async (
  userId: string,
  { graph, id, name }: { graph: WorkflowGraph; id: string; name: string },
) => {
  const { isOn } = await readWorkflow(userId, id);

  if (isOn) {
    refuseUnready(graph);
  }

  await getVaultDb(userId).update(workflow).set({ graph, name }).where(eq(workflow.id, id));
};

export const turnWorkflow = async (userId: string, id: string, on: boolean) => {
  const { graph } = await readWorkflow(userId, id);

  if (on) {
    refuseUnready(graph);
  }

  await getVaultDb(userId)
    .update(workflow)
    .set({ isOn: on, problem: null })
    .where(eq(workflow.id, id));
};

/** Forgets a workflow and its runs. The notes stay as its runs left them. */
export const deleteWorkflow = async (userId: string, id: string) => {
  const db = getVaultDb(userId);

  const runs = db
    .select({ id: workflowRun.id })
    .from(workflowRun)
    .where(eq(workflowRun.workflowId, id));

  await db.batch([
    db.delete(workflowChange).where(inArray(workflowChange.runId, runs)),
    db.delete(workflowRunStep).where(inArray(workflowRunStep.runId, runs)),
    db.delete(workflowRun).where(eq(workflowRun.workflowId, id)),
    db.delete(workflow).where(eq(workflow.id, id)),
  ]);
};

/** A workflow's last runs, the newest first. */
export const listRuns = async (userId: string, workflowId: string) => {
  const db = getVaultDb(userId);

  const runs = await db
    .select({
      at: workflowRun.createdAt,
      event: { path: event.path, title: event.title },
      id: workflowRun.id,
      isTrial: workflowRun.isTrial,
      problem: workflowRun.problem,
      state: workflowRun.state,
    })
    .from(workflowRun)
    .leftJoin(event, eq(event.position, workflowRun.eventPosition))
    .where(eq(workflowRun.workflowId, workflowId))
    .orderBy(desc(workflowRun.createdAt))
    .limit(RUNS_SHOWN);

  const steps = await db
    .select()
    .from(workflowRunStep)
    .where(
      inArray(
        workflowRunStep.runId,
        runs.map(({ id }) => id),
      ),
    )
    .orderBy(asc(workflowRunStep.endedAt));

  return runs.map(
    (run) =>
      ({
        ...run,
        steps: steps
          .filter(({ runId }) => runId === run.id)
          .map(({ answer, did, said, stepId }) => ({
            answer,
            deeds: z.array(deedSchema).parse(did),
            said,
            stepId,
          })),
      }) satisfies WorkflowRun,
  );
};
