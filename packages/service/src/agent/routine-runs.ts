import { ITEM_KINDS } from "@repo/contract/items/item-kind";
import type { ItemKind } from "@repo/contract/items/item-kind";
import { ROUTINE_NEW_SAVES_MAX, ROUTINE_RUNS_KEPT } from "@repo/contract/library/routines";
import type { RoutineRun } from "@repo/contract/library/routines";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import { db } from "@repo/db/drizzle-client";
import { item } from "@repo/db/library-schema";
import { and, asc, eq, gt, inArray, isNull } from "drizzle-orm";

import { serveCron } from "../cron.ts";
import { env } from "../env.ts";
import { mintLibraryId } from "../library/library-ids.ts";
import { errorFields } from "../log.ts";
import { agentEnabled } from "./agent-preference.ts";
import { sendToAgent } from "./agent-sessions.ts";
import type { RoutineRecord } from "./routines.ts";
import { claimSaves, claimScheduled, dueRoutines, keepRun, savesRoutines } from "./routines.ts";
import type { AgentRuntime } from "./runtime.ts";
import { deploymentAgentRuntime } from "./runtime.ts";

const DUE_BATCH = 20;
const SAVES_BATCH = 50;
const SAVES_SETTLE_MS = 90_000;

const NOT_SAVES = new Set<ItemKind>(["note", "folder", "list"]);
const SAVED_KINDS = ITEM_KINDS.filter((kind) => !NOT_SAVES.has(kind));

type Trigger = RoutineRun["trigger"];

const spokenAt = (at: number, timeZone: string) =>
  new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone,
  }).format(at);

export const routineMessage = (
  routine: Pick<RoutineRecord, "instruction" | "name" | "timeZone">,
  run: { readonly trigger: Trigger; readonly at: number; readonly itemIds: readonly string[] },
) => {
  const opening = `This is your routine "${routine.name}"${run.trigger === "manual" ? ", run now" : ""}. It is ${spokenAt(run.at, routine.timeZone)} (${routine.timeZone}). Nobody is watching live, so don't ask questions: do the work, then say in a few lines what you did.`;

  const saves =
    run.itemIds.length === 0 ? [] : [`New saves to read (by id): ${run.itemIds.join(", ")}`];

  return [opening, routine.instruction, ...saves].join("\n\n");
};

const failureOf = async (accountId: string, said: string) =>
  (await agentEnabled(accountId))
    ? said
    : "The agent is off. Turn it on in Settings to run routines.";

export const runRoutine = async (
  runtime: AgentRuntime | null,
  routine: RoutineRecord,
  run: {
    readonly trigger: Trigger;
    readonly at: number;
    readonly itemIds?: readonly string[];
    readonly opId?: string | undefined;
  },
) => {
  const text = routineMessage(routine, { itemIds: run.itemIds ?? [], ...run });
  const runId = run.opId ?? mintLibraryId(run.at);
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
      error: await failureOf(
        routine.accountId,
        refusalText(error, "The agent couldn't start this routine."),
      ),
      status: "failed",
      threadId: null,
      trigger: run.trigger,
    };
  }

  await keepRun(routine, { ...outcome, id: runId }, ROUTINE_RUNS_KEPT);

  return outcome;
};

const newSavesOf = async (routine: RoutineRecord) =>
  await db
    .select({ id: item.id, savedAt: item.savedAt })
    .from(item)
    .where(
      and(
        eq(item.accountId, routine.accountId),
        isNull(item.deletedAt),
        inArray(item.kind, SAVED_KINDS),
        gt(item.savedAt, routine.savesSeenThrough),
      ),
    )
    .orderBy(asc(item.savedAt), asc(item.id))
    .limit(ROUTINE_NEW_SAVES_MAX);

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

const runOnSaves = async (runtime: AgentRuntime | null, now: number) => {
  let ran = 0;

  for (const routine of await savesRoutines(SAVES_BATCH)) {
    const saves = await newSavesOf(routine);
    const newest = saves.at(-1);

    if (
      newest === undefined ||
      (saves.length < ROUTINE_NEW_SAVES_MAX && newest.savedAt > now - SAVES_SETTLE_MS)
    ) {
      continue;
    }

    if (await claimSaves(routine, newest.savedAt)) {
      await runRoutine(runtime, routine, {
        at: now,
        itemIds: saves.map(({ id }) => id),
        trigger: "saves",
      });
      ran += 1;
    }
  }

  return ran;
};

export const runDueRoutines = async (runtime: AgentRuntime | null, now = Date.now()) => ({
  saves: await runOnSaves(runtime, now),
  scheduled: await runScheduled(runtime, now),
});

export const serveRoutinesCron = async (request: Request) =>
  await serveCron(
    request,
    env.CRON_SECRET,
    async () => await runDueRoutines(deploymentAgentRuntime()),
  );
