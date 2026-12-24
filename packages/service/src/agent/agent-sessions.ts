import { NotFoundError } from "@repo/contract/rpc/v1-errors";
import { threadAnswerSchema } from "@repo/contract/workspace/workspace-wire";
import type { agentViewContextSchema } from "@repo/contract/workspace/workspace-wire";
import { agentThread } from "@repo/db/agent-schema";
import { db } from "@repo/db/drizzle-client";
import { opAnswer } from "@repo/db/workspace-schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { z } from "zod";

import { answer } from "../workspace/workspace-access.ts";
import { mintWorkspaceId } from "../workspace/workspace-ids.ts";
import { priorAnswer, writeWorkspace } from "../workspace/workspace-store.ts";
import type { WorkspaceWriter } from "../workspace/workspace-store.ts";
import { errorFields } from "../log.ts";
import { nextDayAt, refuseSendPastLimits, turnsLeftToday } from "./agent-limits.ts";
import { agentEnabled, switchedSchema, writeAgentEnabled } from "./agent-preference.ts";
import { EVE_SESSION_IDLE_MS } from "./agent-model.ts";
import { agentUnavailable } from "./availability.ts";
import type { HeldSession, ThreadRow } from "./agent-threads.ts";
import {
  endTried,
  heldSession,
  openThread,
  purgeSessionless,
  retireThread,
  startedSession,
  threadOf,
  tombstoneSessionEnded,
  tombstonesHoldingSessions,
} from "./agent-threads.ts";
import type { AgentCaller, AgentMessage, AgentPlatform } from "./platform.ts";
import { AgentPlatformError, isSessionEnded } from "./platform.ts";
import type { AgentRuntime } from "./runtime.ts";

const TITLE_MAX_CHARS = 80;

type ThreadAnswer = z.infer<typeof threadAnswerSchema>;

const outlived = (row: ThreadRow, session: HeldSession, now: number) =>
  row.status === "idle" && now - session.startedAt >= EVE_SESSION_IDLE_MS;

const titleOf = (text: string) => {
  const line = text.trim().split("\n", 1)[0] ?? "";

  return line.length > TITLE_MAX_CHARS ? `${line.slice(0, TITLE_MAX_CHARS - 1)}…` : line;
};

const PLATFORM_REFUSALS = {
  ended: () => agentUnavailable({ reason: "unreachable" }),
  refused: () => new NotFoundError(),
  rejected: () => agentUnavailable({ reason: "rejected" }),
  unavailable: () => agentUnavailable({ reason: "unreachable" }),
} satisfies Record<AgentPlatformError["failure"], () => Error>;

const platformRefusal = (cause: unknown) => {
  if (!(cause instanceof AgentPlatformError)) {
    return (
      cause instanceof Error ? cause : new Error("The agent's call failed.", { cause })
    ) satisfies Error;
  }

  console.error({ event: "agent-platform-failed", ...errorFields(cause) });

  return PLATFORM_REFUSALS[cause.failure]() satisfies Error;
};

const refusingPlatformFailures = async <T>(work: () => Promise<T>) => {
  try {
    return await work();
  } catch (error) {
    throw platformRefusal(error);
  }
};

const requireRuntime = (runtime: AgentRuntime | null) => {
  if (runtime === null) {
    throw agentUnavailable({ reason: "unreachable" });
  }

  return runtime;
};

const refusalOf = async (
  { platform }: AgentRuntime,
  session: AgentCaller & { eveSessionId: string },
  message: AgentMessage,
) => {
  try {
    await platform.send(session, session.eveSessionId, message);

    return null;
  } catch (error) {
    if (error instanceof Error) {
      return error;
    }

    throw error;
  }
};

const rotate = async (
  runtime: AgentRuntime,
  superseded: ThreadRow,
  message: AgentMessage,
  now: number,
) =>
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${`${superseded.accountId}:${superseded.id}`}))`,
    );
    const row = await threadOf(superseded.accountId, superseded.id, tx);

    if (row === null) {
      throw new NotFoundError();
    }

    const held = heldSession(row);

    if (held !== null && held.eveSessionId !== superseded.eveSessionId) {
      return await refusalOf(runtime, held, message);
    }

    const caller: AgentCaller = {
      accountId: row.accountId,
      eveSessionNumber: held === null ? row.eveSessionNumber : held.eveSessionNumber + 1,
      threadId: row.id,
    };

    // A create eve already took answers its session and drops whatever message came with it, so the
    // session is made without one. It is recorded even when the message is refused: unrecorded, one
    // that ended would be answered again by every later create, and the thread could never move on.
    const { sessionId } = await runtime.platform.createSession(caller);
    const refusal = await refusalOf(runtime, { ...caller, eveSessionId: sessionId }, message);

    const started = await startedSession(tx, row, {
      id: sessionId,
      now,
      number: caller.eveSessionNumber,
    });

    if (started === null) {
      runtime.background(async () => {
        await runtime.platform.end(caller, sessionId);
      }, `end the eve session made for deleted thread ${row.id}`);
      throw new NotFoundError();
    }

    if (held !== null) {
      runtime.background(async () => {
        await runtime.platform.end(held, held.eveSessionId);
      }, `end the superseded eve session of thread ${row.id}`);
    }

    return refusal;
  });

const deliver = async (
  runtime: AgentRuntime,
  row: ThreadRow,
  message: AgentMessage,
  now: number,
) => {
  const held = heldSession(row);

  if (held !== null && !outlived(row, held, now)) {
    try {
      await runtime.platform.send(held, held.eveSessionId, message);

      return;
    } catch (error) {
      if (!isSessionEnded(error)) {
        throw error;
      }
    }
  }

  const refusal = await rotate(runtime, row, message, now);

  if (refusal !== null) {
    throw refusal;
  }
};

interface SendInput {
  readonly opId?: string | undefined;
  readonly text: string;
  readonly threadId?: string | undefined;
  readonly timeZone?: string | undefined;
  readonly title?: string | undefined;
  readonly viewContext?: z.infer<typeof agentViewContextSchema> | undefined;
}

const clientContextOf = ({ timeZone, viewContext }: SendInput) =>
  timeZone === undefined ? viewContext : { ...viewContext, timeZone };

export const sendToAgent = async (
  runtime: AgentRuntime | null,
  accountId: string,
  input: SendInput,
) => {
  const live = requireRuntime(runtime);
  const { opId } = input;

  const prior =
    opId === undefined ? null : await priorAnswer(db, accountId, opId, threadAnswerSchema);

  if (prior !== null) {
    return prior.value;
  }

  if (!(await agentEnabled(accountId))) {
    throw agentUnavailable({ reason: "off" });
  }

  const now = Date.now();
  const named = input.threadId === undefined ? null : await threadOf(accountId, input.threadId);

  if (input.threadId !== undefined && named === null) {
    throw new NotFoundError();
  }

  if (named?.status !== "running") {
    await refuseSendPastLimits(accountId, now);
  }

  const row =
    named ??
    (await openThread(accountId, {
      id: opId ?? mintWorkspaceId(now),
      now,
      title: titleOf(input.title ?? input.text),
    }));

  if (row === null) {
    throw new NotFoundError();
  }

  await refusingPlatformFailures(async () => {
    await deliver(
      live,
      row,
      { clientContext: clientContextOf(input), idempotencyKey: opId, text: input.text },
      now,
    );
  });

  const sent: ThreadAnswer = { status: "running", threadId: row.id };

  if (opId !== undefined) {
    await db
      .insert(opAnswer)
      .values({ accountId, answer: sent, at: now, opId })
      .onConflictDoNothing();
  }

  return sent;
};

export const cancelAgentTurn = async (
  runtime: AgentRuntime | null,
  accountId: string,
  threadId: string,
) => {
  const { platform } = requireRuntime(runtime);
  const row = await threadOf(accountId, threadId);

  if (row === null) {
    throw new NotFoundError();
  }

  const held = heldSession(row);

  if (held !== null) {
    await refusingPlatformFailures(async () => {
      try {
        await platform.cancel(held, held.eveSessionId);
      } catch (error) {
        if (!isSessionEnded(error)) {
          throw error;
        }
      }
    });
  }

  const after = await threadOf(accountId, threadId);

  return { status: after?.status ?? "idle", threadId } satisfies ThreadAnswer;
};

const stopRunningTurns = async (runtime: AgentRuntime | null, accountId: string) => {
  const running = await db
    .select()
    .from(agentThread)
    .where(
      and(
        eq(agentThread.accountId, accountId),
        eq(agentThread.status, "running"),
        isNull(agentThread.deletedAt),
      ),
    );

  await Promise.all(
    running.map(async (row) => {
      const held = heldSession(row);

      if (runtime === null || held === null) {
        return;
      }

      try {
        await runtime.platform.cancel(held, held.eveSessionId);
      } catch (error) {
        if (!isSessionEnded(error)) {
          console.error({ event: "agent-stop-failed", threadId: row.id, ...errorFields(error) });
        }
      }
    }),
  );
};

export const setAgentEnabled = async (
  runtime: AgentRuntime | null,
  writer: WorkspaceWriter,
  input: { readonly enabled: boolean; readonly opId?: string | undefined },
) => {
  const switched = answer(
    await writeWorkspace(
      writer,
      { answer: switchedSchema, opId: input.opId },
      async (scope) => await writeAgentEnabled(scope, input.enabled),
    ),
  );

  if (!(await agentEnabled(writer.accountId))) {
    await stopRunningTurns(runtime, writer.accountId);
  }

  return switched;
};

type Ending = "ended" | "kept" | "failed";

const endRetired = async (platform: AgentPlatform | null, row: ThreadRow) => {
  const held = heldSession(row);

  if (held !== null) {
    if (platform === null) {
      return "kept" as const;
    }

    await platform.end(held, held.eveSessionId);
    await tombstoneSessionEnded(row);
  }

  return "ended" as const;
};

export const deleteAgentThread = async (
  runtime: AgentRuntime | null,
  accountId: string,
  threadId: string,
) => {
  const retired = await retireThread(accountId, threadId, Date.now());

  if (retired.kind === "absent") {
    throw new NotFoundError();
  }

  if (retired.kind === "retired" && runtime !== null) {
    const { row } = retired;
    runtime.background(async () => {
      await endRetired(runtime.platform, row);
    }, `end the eve session of deleted thread ${row.id}`);
  }

  return { deleted: true } satisfies { deleted: true };
};

const END_BATCH = 10;

const TOMBSTONE_KEPT_MS = 7 * 24 * 60 * 60 * 1000;

const UNBORN_KEPT_MS = 60 * 60 * 1000;

export const purgeRetiredThreads = async (runtime: AgentRuntime | null, now = Date.now()) => {
  const rows = await tombstonesHoldingSessions(END_BATCH);

  const outcomes = await Promise.all(
    rows.map(async (row) => {
      let outcome: Ending = "failed";

      try {
        outcome = await endRetired(runtime?.platform ?? null, row);
      } catch (error) {
        console.error({
          event: "agent-thread-end-failed",
          threadId: row.id,
          ...errorFields(error),
        });
      }

      if (outcome !== "ended") {
        await endTried(row, now);
      }

      return outcome;
    }),
  );

  const tally = { ended: 0, failed: 0, kept: 0, purged: 0 };

  for (const outcome of outcomes) {
    tally[outcome] += 1;
  }

  tally.purged = await purgeSessionless({
    deleted: now - TOMBSTONE_KEPT_MS,
    opened: now - UNBORN_KEPT_MS,
  });

  return tally;
};

export const agentStatus = async (accountId: string, now: number) => ({
  enabled: await agentEnabled(accountId),
  resetsAt: nextDayAt(now),
  turnsLeft: await turnsLeftToday(accountId, now),
});
