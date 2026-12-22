import { db } from "@repo/db/drizzle-client";
import type { DbExecutor, Tx } from "@repo/db/drizzle-client";
import { workspaceState, opAnswer } from "@repo/db/workspace-schema";
import { and, eq, sql } from "drizzle-orm";
import type { z } from "zod";

import { tellMoved } from "../live/live-notices.ts";
import { askJobs } from "./job-queue.ts";
import type { DelayedAsk } from "./job-queue.ts";
import { joinTurnSet } from "./turn-sets.ts";
import type { WorkspaceActor } from "./workspace-principal.ts";
import { RefusedWriteError, refuse } from "./workspace-refusal.ts";
import type { WorkspaceResult } from "./workspace-refusal.ts";

const LOCK_TIMEOUT = "5s";
const LOCK_NOT_AVAILABLE = "55P03";
const FOREIGN_KEY_VIOLATION = "23503";

export type JobKick = (accountId: string) => void;

export interface WorkspaceWriter {
  readonly accountId: string;
  readonly actor: WorkspaceActor;
  readonly kickJobs?: JobKick;
}

export interface WriteRequest<S extends z.ZodType> {
  readonly opId: string | undefined;
  readonly answer: S;
}

type Built<T> = T extends readonly (infer E)[]
  ? readonly Built<E>[]
  : T extends object
    ? { readonly [K in keyof T]: Built<T[K]> }
    : T;

export interface WriteScope {
  readonly tx: Tx;
  readonly accountId: string;
  readonly actor: WorkspaceActor;
  readonly now: number;
  readonly seq: () => Promise<number>;
  readonly set: () => Promise<string | null>;
  readonly savepoint: <T>(part: (scope: WriteScope) => Promise<T>) => Promise<WorkspaceResult<T>>;
  readonly askJobs: (asks: readonly Omit<DelayedAsk, "accountId">[]) => Promise<void>;
}

const raised = (cause: unknown, code: string) => {
  for (let at = cause; at instanceof Error; at = at.cause) {
    if ("code" in at && at.code === code) {
      return true;
    }
  }

  return false;
};

const lockWorkspaceRow = async (tx: Tx, accountId: string) => {
  await tx.execute(sql`select set_config('lock_timeout', ${LOCK_TIMEOUT}, true)`);

  try {
    await tx.insert(workspaceState).values({ accountId }).onConflictDoNothing();
  } catch (error) {
    if (raised(error, FOREIGN_KEY_VIOLATION)) {
      refuse({ kind: "gone" });
    }

    throw error;
  }

  const [held] = await tx
    .select({ accountId: workspaceState.accountId })
    .from(workspaceState)
    .where(eq(workspaceState.accountId, accountId))
    .for("update");

  if (held === undefined) {
    refuse({ kind: "gone" });
  }
};

export const withAccountLock = async <T>(accountId: string, work: (tx: Tx) => Promise<T>) =>
  await db.transaction(async (tx) => {
    await lockWorkspaceRow(tx, accountId);

    return await work(tx);
  });

const isLockTimeout = (cause: unknown) => raised(cause, LOCK_NOT_AVAILABLE);

const takeHead = async (tx: Tx, accountId: string) => {
  const [row] = await tx
    .update(workspaceState)
    .set({ head: sql`${workspaceState.head} + 1` })
    .where(eq(workspaceState.accountId, accountId))
    .returning({ head: workspaceState.head });

  if (row === undefined) {
    throw new Error("the account's workspace row is gone under its own lock");
  }

  return row.head;
};

export const takeWorkspaceHead = async (tx: Tx, accountId: string) => {
  await lockWorkspaceRow(tx, accountId);

  return await takeHead(tx, accountId);
};

// One transaction that takes the next head, telling devices once it commits.
export const movingWorkspace = async <T>(
  accountId: string,
  work: (tx: Tx, seq: number) => Promise<T>,
) => {
  let seq = 0;

  const value = await db.transaction(async (tx) => {
    seq = await takeWorkspaceHead(tx, accountId);

    return await work(tx, seq);
  });

  tellMoved(accountId, seq);

  return value;
};

interface Taken {
  head: number | null;
  jobs: boolean;
  set: string | null;
}

const scopeOf: (tx: Tx, writer: WorkspaceWriter, now: number, taken: Taken) => WriteScope = (
  tx: Tx,
  writer: WorkspaceWriter,
  now: number,
  taken: Taken,
) =>
  ({
    accountId: writer.accountId,
    actor: writer.actor,
    askJobs: async (asks) => {
      if (asks.length === 0) {
        return;
      }

      await askJobs(
        tx,
        asks.map((ask) => ({ ...ask, accountId: writer.accountId })),
        now,
      );
      taken.jobs = true;
    },
    savepoint: async (part) => {
      const before = { ...taken };

      try {
        const value = await tx.transaction(
          async (nested) => await part(scopeOf(nested, writer, now, taken)),
        );

        return { ok: true, value };
      } catch (error) {
        if (!(error instanceof RefusedWriteError)) {
          throw error;
        }

        taken.head = before.head;
        taken.set = before.set;
        taken.jobs = before.jobs;

        return { ok: false, refusal: error.refusal };
      }
    },
    now,
    seq: async () => {
      taken.head ??= await takeHead(tx, writer.accountId);

      return taken.head;
    },
    set: async () => {
      const { actor } = writer;

      if (actor.kind !== "agent") {
        return null;
      }

      taken.set ??= await joinTurnSet(tx, writer.accountId, actor, now);

      return taken.set;
    },
    tx,
  }) satisfies WriteScope;

export const priorAnswer = async <S extends z.ZodType>(
  reader: DbExecutor,
  accountId: string,
  opId: string,
  answer: S,
) => {
  const [row] = await reader
    .select({ answer: opAnswer.answer })
    .from(opAnswer)
    .where(and(eq(opAnswer.accountId, accountId), eq(opAnswer.opId, opId)));

  return (row === undefined ? null : { value: answer.parse(row.answer) }) satisfies {
    readonly value: z.output<S>;
  } | null;
};

export type WorkspaceWork<S extends z.ZodType> = (scope: WriteScope) => Promise<Built<z.input<S>>>;

export const writeWorkspace = async <S extends z.ZodType>(
  writer: WorkspaceWriter,
  request: WriteRequest<S>,
  work: WorkspaceWork<S>,
) => {
  const { accountId } = writer;
  const { answer, opId } = request;
  const taken: Taken = { head: null, jobs: false, set: null };

  try {
    const value = await withAccountLock(accountId, async (tx) => {
      const prior = opId === undefined ? null : await priorAnswer(tx, accountId, opId, answer);

      if (prior !== null) {
        return prior.value;
      }

      const now = Date.now();
      const written = answer.parse(await work(scopeOf(tx, writer, now, taken)));

      if (opId !== undefined) {
        await tx.insert(opAnswer).values({ accountId, answer: written, at: now, opId });
      }

      return written;
    });

    if (taken.head !== null) {
      tellMoved(accountId, taken.head);
    }

    if (taken.jobs) {
      writer.kickJobs?.(accountId);
    }

    return { ok: true, value } satisfies WorkspaceResult<z.output<S>>;
  } catch (error) {
    if (error instanceof RefusedWriteError) {
      return { ok: false, refusal: error.refusal } satisfies WorkspaceResult<z.output<S>>;
    }

    if (isLockTimeout(error)) {
      return { ok: false, refusal: { kind: "busy" } } satisfies WorkspaceResult<z.output<S>>;
    }

    throw error;
  }
};
