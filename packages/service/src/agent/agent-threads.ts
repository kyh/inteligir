import type {
  threadEventRowSchema,
  threadRowSchema,
} from "@repo/contract/workspace/workspace-wire";
import { agentThread, agentThreadEvent, agentThreadStatus, agentTurn } from "@repo/db/agent-schema";
import { db } from "@repo/db/drizzle-client";
import type { DbExecutor, Tx } from "@repo/db/drizzle-client";
import { and, asc, desc, eq, gt, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import type { AnyColumn } from "drizzle-orm";
import { z } from "zod";

import { takeWorkspaceHead } from "../workspace/workspace-store.ts";
import type { TurnStop } from "./agent-limits.ts";
import type { ThreadPosition } from "./thread-events.ts";
import { cursorOf } from "./thread-events.ts";

export type ThreadRow = typeof agentThread.$inferSelect;

const liveThreadIs = (accountId: string, threadId: string) =>
  and(
    eq(agentThread.accountId, accountId),
    eq(agentThread.id, threadId),
    isNull(agentThread.deletedAt),
  );

export const threadOf = async (accountId: string, threadId: string, executor: DbExecutor = db) => {
  const [row] = await executor.select().from(agentThread).where(liveThreadIs(accountId, threadId));

  return row ?? null;
};

export const openThread = async (
  accountId: string,
  thread: { readonly id: string; readonly title: string; readonly now: number },
) => {
  await db.transaction(async (tx) => {
    const seq = await takeWorkspaceHead(tx, accountId);
    await tx
      .insert(agentThread)
      .values({
        accountId,
        createdAt: thread.now,
        eveSessionNumber: 1,
        id: thread.id,
        seq,
        status: "idle",
        title: thread.title,
        updatedAt: thread.now,
      })
      .onConflictDoNothing();
  });

  return await threadOf(accountId, thread.id);
};

export interface HeldSession {
  readonly accountId: string;
  readonly threadId: string;
  readonly eveSessionId: string;
  readonly eveSessionNumber: number;
  readonly startedAt: number;
}

export const heldSession = (row: ThreadRow) =>
  (row.eveSessionId === null || row.eveSessionStartedAt === null
    ? null
    : {
        accountId: row.accountId,
        eveSessionId: row.eveSessionId,
        eveSessionNumber: row.eveSessionNumber,
        startedAt: row.eveSessionStartedAt,
        threadId: row.id,
      }) satisfies HeldSession | null;

export const openTurnOf = (accountId: AnyColumn, threadId: AnyColumn, number?: AnyColumn) =>
  db
    .select({ number: agentTurn.number })
    .from(agentTurn)
    .where(
      and(
        eq(agentTurn.accountId, accountId),
        eq(agentTurn.threadId, threadId),
        number === undefined ? undefined : eq(agentTurn.number, number),
        isNull(agentTurn.settledAt),
      ),
    );

const statusOfTurns = sql<
  ThreadRow["status"]
>`(case when exists (${openTurnOf(agentThread.accountId, agentThread.id)}) then 'running' else 'idle' end)::${sql.identifier(agentThreadStatus.enumName)}`;

interface ThreadAt {
  readonly accountId: string;
  readonly threadId: string;
}

const followTurns = async (tx: Tx, thread: ThreadAt, seq: number, now: number) => {
  await tx
    .update(agentThread)
    .set({ seq, status: statusOfTurns, updatedAt: now })
    .where(liveThreadIs(thread.accountId, thread.threadId));
};

export const turnMoved = async <T>(thread: ThreadAt, now: number, write: (tx: Tx) => Promise<T>) =>
  await db.transaction(async (tx) => {
    const seq = await takeWorkspaceHead(tx, thread.accountId);
    const written = await write(tx);
    await followTurns(tx, thread, seq, now);

    return written;
  });

export const threadFollowsTurns = async (thread: ThreadAt, now: number) => {
  await db.transaction(async (tx) => {
    await followTurns(tx, thread, await takeWorkspaceHead(tx, thread.accountId), now);
  });
};

export const startedSession = async (
  executor: DbExecutor,
  row: ThreadRow,
  session: { readonly number: number; readonly id: string; readonly now: number },
) => {
  const [updated] = await executor
    .update(agentThread)
    .set({
      eveSessionId: session.id,
      eveSessionNumber: session.number,
      eveSessionStartedAt: session.now,
      updatedAt: session.now,
    })
    .where(liveThreadIs(row.accountId, row.id))
    .returning();

  return updated ?? null;
};

type Retired =
  | { readonly kind: "retired"; readonly row: ThreadRow }
  | { readonly kind: "already" | "absent" };

export const retireThread = async (accountId: string, threadId: string, now: number) =>
  await db.transaction(async (tx) => {
    const seq = await takeWorkspaceHead(tx, accountId);

    const [row] = await tx
      .update(agentThread)
      .set({ deletedAt: now, seq, title: "" })
      .where(liveThreadIs(accountId, threadId))
      .returning();

    if (row !== undefined) {
      await tx
        .delete(agentThreadEvent)
        .where(
          and(eq(agentThreadEvent.accountId, accountId), eq(agentThreadEvent.threadId, threadId)),
        );

      return { kind: "retired", row } satisfies Retired;
    }

    const [tombstone] = await tx
      .select({ id: agentThread.id })
      .from(agentThread)
      .where(and(eq(agentThread.accountId, accountId), eq(agentThread.id, threadId)));

    return { kind: tombstone === undefined ? "absent" : "already" } satisfies Retired;
  });

const tombstoneIs = (row: ThreadRow) =>
  and(
    eq(agentThread.accountId, row.accountId),
    eq(agentThread.id, row.id),
    isNotNull(agentThread.deletedAt),
  );

export const tombstonesHoldingSessions = async (limit: number) =>
  await db
    .select()
    .from(agentThread)
    .where(and(isNotNull(agentThread.deletedAt), isNotNull(agentThread.eveSessionId)))
    .orderBy(sql`${agentThread.purgeTriedAt} asc nulls first`, asc(agentThread.deletedAt))
    .limit(limit);

export const endTried = async (row: ThreadRow, now: number) => {
  await db.update(agentThread).set({ purgeTriedAt: now }).where(tombstoneIs(row));
};

export const tombstoneSessionEnded = async (row: ThreadRow) => {
  await db
    .update(agentThread)
    .set({ eveSessionId: null, eveSessionStartedAt: null })
    .where(tombstoneIs(row));
};

export const purgeSessionless = async (before: {
  readonly deleted: number;
  readonly opened: number;
}) => {
  const purged = await db
    .delete(agentThread)
    .where(
      and(
        isNull(agentThread.eveSessionId),
        or(
          lt(agentThread.deletedAt, before.deleted),
          and(isNull(agentThread.deletedAt), lt(agentThread.createdAt, before.opened)),
        ),
      ),
    )
    .returning({ id: agentThread.id });

  return purged.length;
};

type ThreadListed = z.infer<typeof threadRowSchema>;

const listed = (row: ThreadRow) =>
  ({
    createdAt: row.createdAt,
    id: row.id,
    status: row.status,
    title: row.title,
    updatedAt: row.updatedAt,
  }) satisfies ThreadListed;

export const listThreads = async (
  accountId: string,
  page: { readonly cursor: number; readonly limit: number },
) => {
  const rows = await db
    .select()
    .from(agentThread)
    .where(
      and(
        eq(agentThread.accountId, accountId),
        isNull(agentThread.deletedAt),
        isNotNull(agentThread.eveSessionId),
      ),
    )
    .orderBy(desc(agentThread.updatedAt), asc(agentThread.id))
    .offset(page.cursor)
    .limit(page.limit + 1);

  const shown = rows.slice(0, page.limit);

  return {
    cursor: rows.length > page.limit ? page.cursor + shown.length : null,
    threads: shown.map(listed),
  } satisfies { cursor: number | null; threads: ThreadListed[] };
};

export interface TurnAt {
  readonly accountId: string;
  readonly threadId: string;
  readonly eveSessionNumber: number;
  readonly eveTurnId: string;
}

export const turnIs = (at: TurnAt) =>
  and(
    eq(agentTurn.accountId, at.accountId),
    eq(agentTurn.threadId, at.threadId),
    eq(agentTurn.eveSessionNumber, at.eveSessionNumber),
    eq(agentTurn.eveTurnId, at.eveTurnId),
  );

export const keepTurn = async (executor: DbExecutor, at: TurnAt, now: number) => {
  await executor
    .insert(agentTurn)
    .values({
      ...at,
      number: sql`(select coalesce(max(${agentTurn.number}), 0) + 1 from ${agentTurn} where ${agentTurn.accountId} = ${at.accountId} and ${agentTurn.threadId} = ${at.threadId})`,
      startedAt: now,
    })
    .onConflictDoNothing({
      target: [
        agentTurn.accountId,
        agentTurn.threadId,
        agentTurn.eveSessionNumber,
        agentTurn.eveTurnId,
      ],
    });
};

export const turnOf = async (executor: DbExecutor, at: TurnAt) => {
  const [row] = await executor
    .select({
      number: agentTurn.number,
      settledAt: agentTurn.settledAt,
      stopReason: agentTurn.stopReason,
    })
    .from(agentTurn)
    .where(turnIs(at));

  return row ?? null;
};

export const stampTurnStop = async (executor: DbExecutor, at: TurnAt, stop: TurnStop) => {
  await executor
    .update(agentTurn)
    .set({ stopReason: stop })
    .where(and(turnIs(at), isNull(agentTurn.stopReason)));
};

export type ThreadEventRow = z.infer<typeof threadEventRowSchema>;

const storedEvent = z.json();

const recordedAfter = ({ index, line, session }: ThreadPosition) =>
  or(
    gt(agentThreadEvent.eveSessionNumber, session),
    and(eq(agentThreadEvent.eveSessionNumber, session), gt(agentThreadEvent.line, line)),
    and(
      eq(agentThreadEvent.eveSessionNumber, session),
      eq(agentThreadEvent.line, line),
      gt(agentThreadEvent.index, index),
    ),
  );

interface KeptEvent {
  readonly position: ThreadPosition;
  readonly row: ThreadEventRow;
}

const keptOf = (row: typeof agentThreadEvent.$inferSelect) => {
  const position = { index: row.index, line: row.line, session: row.eveSessionNumber };

  return {
    position,
    row: {
      at: row.at,
      event: storedEvent.parse(row.event),
      eventId: cursorOf(position),
      threadId: row.threadId,
      type: row.type,
    },
  } satisfies KeptEvent;
};

export const keptEventAt = async (
  accountId: string,
  threadId: string,
  { index, line, session }: ThreadPosition,
) => {
  const [row] = await db
    .select()
    .from(agentThreadEvent)
    .where(
      and(
        eq(agentThreadEvent.accountId, accountId),
        eq(agentThreadEvent.threadId, threadId),
        eq(agentThreadEvent.eveSessionNumber, session),
        eq(agentThreadEvent.line, line),
        eq(agentThreadEvent.index, index),
      ),
    );

  return row === undefined ? null : keptOf(row).row;
};

export const threadHistory = async (
  accountId: string,
  page: {
    readonly threadId: string;
    readonly after: ThreadPosition | null;
    readonly limit: number;
  },
) => {
  const rows = await db
    .select()
    .from(agentThreadEvent)
    .where(
      and(
        eq(agentThreadEvent.accountId, accountId),
        eq(agentThreadEvent.threadId, page.threadId),
        page.after === null ? undefined : recordedAfter(page.after),
      ),
    )
    .orderBy(
      asc(agentThreadEvent.eveSessionNumber),
      asc(agentThreadEvent.line),
      asc(agentThreadEvent.index),
    )
    .limit(page.limit);

  return rows.map(keptOf);
};
