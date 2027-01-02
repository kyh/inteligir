import type { Answer, WorkflowGraph } from "@repo/contract/workflows/workflow-graph";
import { stepAfter, triggerOf, workflowGraphSchema } from "@repo/contract/workflows/workflow-graph";
import type { Deed } from "@repo/contract/workflows/workflows-schema";
import { getVaultDb } from "@repo/db/drizzle-client";
import { workflowRun, workflowRunStep } from "@repo/db/drizzle-schema-vault";
import { and, desc, eq } from "drizzle-orm";
import { FatalError, RetryableError } from "workflow";

import { errorFields } from "../log.ts";
import { ModelRefusalError } from "../meaning/model-refusal-error.ts";
import { RefusalError } from "../vault/refusal-error.ts";
import { changeVault } from "../vault/vault-store.ts";
import { answerQuestion, holdsWords } from "./answer-question.ts";
import { carryOut } from "./carry-out.ts";
import { writeChanges } from "./draft.ts";
import type { Change } from "./draft.ts";
import { findHappened } from "./happened.ts";
import { keepChange } from "./undo-run.ts";
import { stopWorkflow } from "./workflow-store.ts";

const FAILED_IN_A_ROW = 5;

const WENT_WRONG = "Something went wrong here. The run was tried a few times.";

const findRun = async (userId: string, runId: string) => {
  const [run] = await getVaultDb(userId)
    .select({
      eventPosition: workflowRun.eventPosition,
      graph: workflowRun.graph,
      isTrial: workflowRun.isTrial,
      problem: workflowRun.problem,
      state: workflowRun.state,
      workflowId: workflowRun.workflowId,
    })
    .from(workflowRun)
    .where(eq(workflowRun.id, runId));

  return run === undefined ? null : { ...run, graph: workflowGraphSchema.parse(run.graph) };
};

interface Taken {
  readonly answer: Answer | null;
  readonly changes: readonly Change[];
  readonly deeds: readonly Deed[];
  readonly said: string;
}

type Run = NonNullable<Awaited<ReturnType<typeof findRun>>>;

const perform = async (userId: string, { eventPosition, graph }: Run, stepId: string) => {
  const step = graph.steps.find(({ id }) => id === stepId);
  const happened = await findHappened(userId, eventPosition);

  if (step === undefined) {
    throw new Error("A run at a step its workflow doesn't have");
  }

  switch (step.kind) {
    case "when": {
      return { answer: null, changes: [], deeds: [], said: "" } satisfies Taken;
    }

    case "words": {
      return { changes: [], deeds: [], ...holdsWords(happened, step.words) } satisfies Taken;
    }

    case "ask": {
      return {
        changes: [],
        deeds: [],
        ...(await answerQuestion(userId, happened, step.question)),
      } satisfies Taken;
    }

    case "do": {
      return { answer: null, ...(await carryOut(userId, happened, step)) } satisfies Taken;
    }

    default: {
      return step satisfies never;
    }
  }
};

// WARNING: what a step did to the notes and the record of it are kept together, so none is done twice.
const keep = async (
  userId: string,
  { isTrial }: Run,
  { runId, stepId, taken }: { runId: string; stepId: string; taken: Taken },
) => {
  const { answer, changes, deeds, said } = taken;

  const record = getVaultDb(userId)
    .insert(workflowRunStep)
    .values({ answer, did: deeds, endedAt: new Date(), runId, said, stepId });

  if (isTrial || changes.length === 0) {
    await record;

    return;
  }

  await changeVault(
    userId,
    async (files) => {
      await writeChanges(files, changes);
    },
    {
      along: () => [
        ...changes.map((change) => keepChange(userId, { runId, stepId }, change)),
        record,
      ],
    },
  );
};

const nextOf = (graph: WorkflowGraph, stepId: string, answer: Answer | null) =>
  stepAfter(graph, stepId, answer)?.id ?? null;

/** Takes a run up, and answers its first step after the trigger. Null when it is over already. */
export const beginRun = async (userId: string, runId: string) => {
  "use step";

  const run = await findRun(userId, runId);

  if (run === null || (run.state !== "waiting" && run.state !== "running")) {
    return null;
  }

  await getVaultDb(userId)
    .update(workflowRun)
    .set({ state: "running" })
    .where(eq(workflowRun.id, runId));

  return nextOf(run.graph, triggerOf(run.graph).id, null);
};

/** Takes one step, and answers the next, or null after the last. */
export const takeStep = async (userId: string, runId: string, stepId: string) => {
  "use step";

  const db = getVaultDb(userId);
  const run = await findRun(userId, runId);

  if (run === null || run.state !== "running") {
    return null;
  }

  const [before] = await db
    .select({ answer: workflowRunStep.answer })
    .from(workflowRunStep)
    .where(and(eq(workflowRunStep.runId, runId), eq(workflowRunStep.stepId, stepId)));

  if (before !== undefined) {
    return nextOf(run.graph, stepId, before.answer);
  }

  try {
    const taken = await perform(userId, run, stepId);
    await keep(userId, run, { runId, stepId, taken });

    return nextOf(run.graph, stepId, taken.answer);
  } catch (error) {
    console.error({ event: "workflow-step-failed", ...errorFields(error) });

    await db
      .update(workflowRun)
      .set({
        problem:
          error instanceof RefusalError || error instanceof ModelRefusalError
            ? error.message
            : WENT_WRONG,
      })
      .where(eq(workflowRun.id, runId));

    // WARNING: Vercel keeps what is thrown here, so it says nothing of what the notes hold.
    throw error instanceof RefusalError
      ? new FatalError("The step was refused")
      : new RetryableError("The step failed", { retryAfter: "1m" });
  }
};

/** Ends a run that got through. */
export const endRun = async (userId: string, runId: string) => {
  "use step";

  await getVaultDb(userId)
    .update(workflowRun)
    .set({ endedAt: new Date(), problem: null, state: "done" })
    .where(and(eq(workflowRun.id, runId), eq(workflowRun.state, "running")));
};

/** Ends a run that couldn't get through, and turns its workflow off after a few in a row. */
export const failRun = async (userId: string, runId: string) => {
  "use step";

  const db = getVaultDb(userId);

  await db
    .update(workflowRun)
    .set({ endedAt: new Date(), state: "failed" })
    .where(and(eq(workflowRun.id, runId), eq(workflowRun.state, "running")));

  const run = await findRun(userId, runId);

  if (run === null || run.isTrial) {
    return;
  }

  const last = await db
    .select({ state: workflowRun.state })
    .from(workflowRun)
    .where(and(eq(workflowRun.workflowId, run.workflowId), eq(workflowRun.isTrial, false)))
    .orderBy(desc(workflowRun.createdAt))
    .limit(FAILED_IN_A_ROW);

  if (last.length === FAILED_IN_A_ROW && last.every(({ state }) => state === "failed")) {
    await stopWorkflow(
      userId,
      run.workflowId,
      `It was turned off after ${String(FAILED_IN_A_ROW)} runs in a row failed. ${run.problem ?? WENT_WRONG}`,
    );
  }
};
