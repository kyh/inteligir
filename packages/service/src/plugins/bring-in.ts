import { getSiteDb } from "@repo/db/drizzle-client";
import { bookmarkRun } from "@repo/db/drizzle-schema-site";
import { and, asc, eq, isNull, lte, or } from "drizzle-orm";

import { startBackground } from "../background.ts";
import { recordEvent } from "../events/event-log.ts";
import { errorFields } from "../log.ts";
import { fetchPage } from "../pages/page-fetch.ts";
import type { PageFetch } from "../pages/page-fetch.ts";
import { keepPage } from "../vault/notes.ts";
import { tidyRuns } from "../workflows/workflow-runs.ts";
import {
  addBookmarks,
  markFailed,
  markSaved,
  retryFailed,
  waitingBookmarks,
} from "./bookmark-queue.ts";
import type { WaitingBookmark } from "./bookmark-queue.ts";
import { keepRefusal, markChecked, readConnection } from "./connection-store.ts";
import type { ConnectedPlugin } from "./plugin.ts";
import { PluginRefusalError } from "./plugin-refusal-error.ts";
import { CONNECTED_PLUGINS, PLUGINS } from "./plugins.ts";

const MINUTE_MS = 60_000;

// WARNING: longer than Vercel lets a function run, so a run cut short never overlaps the next.
const LEASE_MS = 6 * MINUTE_MS;

const SAVING_MS = 3 * MINUTE_MS;

// WARNING: with one person's saving after it, this stays within the 5 minutes Vercel lets a function run.
const STARTING_MS = MINUTE_MS;

// WARNING: less than the schedule's hour, which Vercel moves by up to 15 minutes each time.
const NEXT_MS = 30 * MINUTE_MS;

// WARNING: a run that took longer leaves no time for another in one function, so the schedule takes it.
const AGAIN_WITHIN_MS = MINUTE_MS;

const RUN_MAX = 500;

const AT_ONCE = 3;

const claimRun = async (userId: string, { asked, now }: { asked: boolean; now: Date }) => {
  const claimed = { dueAt: now, runningUntil: new Date(now.getTime() + LEASE_MS) };
  const idle = or(isNull(bookmarkRun.runningUntil), lte(bookmarkRun.runningUntil, now));

  const rows = await getSiteDb()
    .insert(bookmarkRun)
    .values({ ...claimed, userId })
    .onConflictDoUpdate({
      set: claimed,
      setWhere: asked ? idle : and(idle, lte(bookmarkRun.dueAt, now)),
      target: bookmarkRun.userId,
    })
    .returning({ userId: bookmarkRun.userId });

  return rows.length > 0;
};

const askAgain = async (userId: string) => {
  await getSiteDb()
    .update(bookmarkRun)
    .set({ dueAt: new Date() })
    .where(eq(bookmarkRun.userId, userId));
};

const endRun = async (userId: string, startedAt: Date) => {
  const db = getSiteDb();
  const itself = eq(bookmarkRun.userId, userId);

  const [, ended] = await db.batch([
    db
      .update(bookmarkRun)
      .set({ dueAt: new Date(Date.now() + NEXT_MS) })
      .where(and(itself, lte(bookmarkRun.dueAt, startedAt))),
    db
      .update(bookmarkRun)
      .set({ runningUntil: null })
      .where(itself)
      .returning({ dueAt: bookmarkRun.dueAt }),
  ]);

  return ended.some(({ dueAt }) => dueAt <= new Date());
};

/** Has the schedule look after a person from now on, if it didn't. */
export const lookHourly = async (userId: string) => {
  await getSiteDb().insert(bookmarkRun).values({ dueAt: new Date(), userId }).onConflictDoNothing();
};

export const isBringingIn = async (userId: string) => {
  const [run] = await getSiteDb()
    .select({ until: bookmarkRun.runningUntil })
    .from(bookmarkRun)
    .where(eq(bookmarkRun.userId, userId));

  return run !== undefined && run.until !== null && run.until > new Date();
};

const collectFrom = async (userId: string, { find, source }: ConnectedPlugin) => {
  const known = await readConnection(userId, source);

  if (known === null) {
    return;
  }

  const isFirst = known.checkedAt === null;

  try {
    const found = await find(userId, isFirst);

    if (found === null) {
      return;
    }

    await addBookmarks(
      userId,
      source,
      found.toReversed().map((item) => ({ ...item, isOld: isFirst })),
    );
    await markChecked(userId, source);
  } catch (error) {
    if (!(error instanceof PluginRefusalError)) {
      throw error;
    }

    console.error({ event: "plugin-refused", source, ...errorFields(error) });
    await keepRefusal(userId, source, error);
  }
};

const save = async (userId: string, fetch: PageFetch, item: WaitingBookmark) => {
  const page = await PLUGINS[item.source].page(fetch, item);
  const { created, path } = await keepPage(userId, page);
  const title = page.title === "" ? page.url : page.title;

  await recordEvent(
    userId,
    { path, source: item.source, title, url: page.url },
    { along: [markSaved(userId, item)], isQuiet: item.isOld || !created },
  );
};

const saveWaiting = async (userId: string, fetch: PageFetch) => {
  const until = performance.now() + SAVING_MS;
  const waiting = await waitingBookmarks(userId, RUN_MAX);

  const work = async () => {
    for (let item = waiting.shift(); item !== undefined; item = waiting.shift()) {
      if (performance.now() > until) {
        return;
      }

      try {
        // oxlint-disable-next-line no-await-in-loop -- each worker takes one at a time
        await save(userId, fetch, item);
      } catch (error) {
        console.error({ event: "bookmark-failed", source: item.source, ...errorFields(error) });
        // oxlint-disable-next-line no-await-in-loop -- each worker takes one at a time
        await markFailed(userId, item);
      }
    }
  };

  await Promise.all(Array.from({ length: AT_ONCE }, work));
};

/**
 * Brings what is new in a person's plugins into their vault, unless the next run isn't due and they
 * didn't ask. Asked for while another run of theirs is on, it follows that one.
 */
export const bringIn = async (
  userId: string,
  { asked, fetch = fetchPage }: { asked: boolean; fetch?: PageFetch },
): Promise<void> => {
  const startedAt = new Date();

  if (!(await claimRun(userId, { asked, now: startedAt }))) {
    if (asked) {
      await askAgain(userId);
    }

    return;
  }

  let isAskedAgain = false;

  try {
    if (asked) {
      await retryFailed(userId);
    }

    for (const plugin of CONNECTED_PLUGINS) {
      // oxlint-disable-next-line no-await-in-loop -- one after another leaves the database to the person
      await collectFrom(userId, plugin);
    }

    await saveWaiting(userId, fetch);
    await tidyRuns(userId);
  } finally {
    isAskedAgain = await endRun(userId, startedAt);
  }

  if (isAskedAgain && Date.now() - startedAt.getTime() < AGAIN_WITHIN_MS) {
    await bringIn(userId, { asked: true, fetch });
  }
};

/**
 * Brings in what is new for everyone whose next run is due, who waited longest first. Whoever it has
 * no time for is first in line at the next.
 */
export const bringInDue = async () => {
  const until = performance.now() + STARTING_MS;

  const due = await getSiteDb()
    .select({ userId: bookmarkRun.userId })
    .from(bookmarkRun)
    .where(lte(bookmarkRun.dueAt, new Date()))
    .orderBy(asc(bookmarkRun.dueAt));

  for (const { userId } of due) {
    if (performance.now() > until) {
      return;
    }

    // oxlint-disable-next-line no-await-in-loop -- one person's run at a time, as one function has to do them all
    await bringIn(userId, { asked: false });
  }
};

/** Starts a run its owner asked for, and answers without waiting for it. */
export const startBringingIn = (userId: string) => {
  startBackground(async () => {
    await bringIn(userId, { asked: true });
  }, "bring-in");
};
