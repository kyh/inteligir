import { getVaultDb } from "@repo/db/drizzle-client";
import { event } from "@repo/db/drizzle-schema-vault";
import { count, gt } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";

import { runsFor, startRuns } from "../workflows/workflow-runs.ts";

/** Something that happened. What it says is a stranger's words, never an instruction. */
export type NewEvent = Omit<typeof event.$inferInsert, "happenedAt" | "position">;

const DAY_MS = 86_400_000;

const EVENTS_A_DAY = 2000;

/** Whether a person's log has no more room today. */
export const isLogFull = async (userId: string) => {
  const [today] = await getVaultDb(userId)
    .select({ events: count() })
    .from(event)
    .where(gt(event.happenedAt, new Date(Date.now() - DAY_MS)));

  return (today?.events ?? 0) >= EVENTS_A_DAY;
};

/**
 * Adds an event to a person's log, and starts the workflows that wait for one like it. `along` is kept
 * with it or not at all. An `isQuiet` one starts nothing: it happened before its source was connected.
 */
export const recordEvent = async (
  userId: string,
  happened: NewEvent,
  {
    along = [],
    isQuiet = false,
  }: { along?: readonly BatchItem<"sqlite">[]; isQuiet?: boolean } = {},
) => {
  const db = getVaultDb(userId);
  const runs = isQuiet ? [] : await runsFor(userId, happened);

  await db.batch([
    db.insert(event).values({ ...happened, happenedAt: new Date() }),
    ...runs.map(({ insert }) => insert),
    ...along,
  ]);

  await startRuns(
    userId,
    runs.map(({ id }) => id),
  );
};
