import { ROUTINE_RUNS_KEPT } from "@repo/contract/workspace/routines";
import type { RoutineRun } from "@repo/contract/workspace/routines";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import {
  AgentUnavailableError,
  agentUnavailableSchema,
  isOrpcError,
} from "@repo/contract/rpc/v1-errors";

import { serveCron } from "../cron.ts";
import { env } from "../env.ts";
import { mintWorkspaceId } from "../workspace/workspace-ids.ts";
import { errorFields } from "../log.ts";
import { sendToAgent } from "./agent-sessions.ts";
import type { RoutineRecord } from "./routines.ts";
import { claimScheduled, dueRoutines, keepRun } from "./routines.ts";
import type { AgentRuntime } from "./runtime.ts";
import { deploymentAgentRuntime } from "./runtime.ts";

const DUE_BATCH = 20;

type Trigger = RoutineRun["trigger"];

const spokenAt = (at: number, timeZone: string) =>
  new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone,
  }).format(at);

const routineMessage = (
  routine: Pick<RoutineRecord, "instruction" | "name" | "timeZone">,
  run: { readonly trigger: Trigger; readonly at: number },
) => {
  const opening = `This is your routine "${routine.name}"${run.trigger === "manual" ? ", run now" : ""}. It is ${spokenAt(run.at, routine.timeZone)} (${routine.timeZone}). Nobody is watching live, so don't ask questions: do the work, then say in a few lines what you did.`;

  return [opening, routine.instruction].join("\n\n");
};

const switchedOff = (cause: unknown) =>
  isOrpcError(cause) &&
  cause.code === AgentUnavailableError.code &&
  agentUnavailableSchema.safeParse(cause.data).data?.reason === "off";

const failureOf = (cause: unknown) =>
  switchedOff(cause)
    ? "The agent is off. Turn it on in Settings to run routines."
    : refusalText(cause, "The agent couldn't start this routine.");

export const runRoutine = async (
  runtime: AgentRuntime | null,
  routine: RoutineRecord,
  run: {
    readonly trigger: Trigger;
    readonly at: number;
    readonly opId?: string | undefined;
  },
) => {
  const text = routineMessage(routine, run);
  const runId = run.opId ?? mintWorkspaceId(run.at);
  let outcome: RoutineRun;

  try {
    const { threadId } = await sendToAgent(runtime, routine.accountId, {
      opId: runId,
      text,
      timeZone: routine.timeZone,
      title: routine.name,
    });

    outcome = { at: run.at, error: null, status: "started", threadId, trigger: run.trigger };
  } catch (error) {
    if (!isOrpcError(error) || !error.defined) {
      console.error({ event: "routine-failed", routineId: routine.id, ...errorFields(error) });
    }

    outcome = {
      at: run.at,
      error: failureOf(error),
      status: "failed",
      threadId: null,
      trigger: run.trigger,
    };
  }

  await keepRun(routine, { ...outcome, id: runId }, ROUTINE_RUNS_KEPT);

  return outcome;
};

const runScheduled = async (runtime: AgentRuntime | null, now: number) => {
  let ran = 0;

  for (const routine of await dueRoutines(now, DUE_BATCH)) {
    if (await claimScheduled(routine, now)) {
      await runRoutine(runtime, routine, { at: now, trigger: "schedule" });
      ran += 1;
    }
  }

  return ran;
};

export const runDueRoutines = async (runtime: AgentRuntime | null, now = Date.now()) => ({
  scheduled: await runScheduled(runtime, now),
});

export const serveRoutinesCron = async (request: Request) =>
  await serveCron(
    request,
    env.CRON_SECRET,
    async () => await runDueRoutines(deploymentAgentRuntime()),
  );
