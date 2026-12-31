import { db } from "@repo/db/drizzle-client";
import { meaning, notePassage, noteReading, vaultFile } from "@repo/db/drizzle-schema";
import {
  and,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lte,
  notExists,
  or,
  sql,
} from "drizzle-orm";

import { startBackground } from "../background.ts";
import { errorFields } from "../log.ts";
import { embedTexts } from "./embed.ts";
import { ModelRefusalError } from "./model-refusal-error.ts";
import { passagesOf } from "./passages.ts";

const MINUTE_MS = 60_000;

// WARNING: longer than Vercel lets a function run, so a reading cut short never overlaps the next.
const LEASE_MS = 6 * MINUTE_MS;

const READING_MS = 3 * MINUTE_MS;

const EMBED_MS = 30_000;

const NOTES_AT_ONCE = 25;

// WARNING: the model takes 300,000 tokens in one call.
const PASSAGES_AT_ONCE = 100;

const IS_NOTE = and(isNotNull(vaultFile.text), sql`lower(${vaultFile.path}) like '%.md'`);

const SAME_NOTE = and(
  eq(noteReading.userId, vaultFile.userId),
  eq(noteReading.path, vaultFile.path),
);

const claim = async (userId: string) => {
  const now = new Date();

  const rows = await db
    .update(meaning)
    .set({ runningUntil: new Date(now.getTime() + LEASE_MS) })
    .where(
      and(
        eq(meaning.userId, userId),
        or(isNull(meaning.runningUntil), lte(meaning.runningUntil, now)),
      ),
    )
    .returning({ userId: meaning.userId });

  return rows.length > 0;
};

const release = async (userId: string, problem: string | null) => {
  await db.update(meaning).set({ problem, runningUntil: null }).where(eq(meaning.userId, userId));
};

const forgetGone = async (userId: string) => {
  const held = db.select({ path: vaultFile.path }).from(vaultFile).where(and(SAME_NOTE, IS_NOTE));

  await db.delete(noteReading).where(and(eq(noteReading.userId, userId), notExists(held)));
};

const unreadNotes = async (userId: string) =>
  await db
    .select({ hash: vaultFile.hash, path: vaultFile.path, text: vaultFile.text })
    .from(vaultFile)
    .leftJoin(noteReading, SAME_NOTE)
    .where(
      and(
        eq(vaultFile.userId, userId),
        IS_NOTE,
        sql`${noteReading.hash} is distinct from ${vaultFile.hash}`,
      ),
    )
    .orderBy(desc(vaultFile.modifiedAt))
    .limit(NOTES_AT_ONCE);

type NewPassage = Omit<typeof notePassage.$inferInsert, "userId">;

const embedded = async (parts: readonly Omit<NewPassage, "embedding">[]) => {
  const passages: NewPassage[] = [];

  for (let at = 0; at < parts.length; at += PASSAGES_AT_ONCE) {
    const some = parts.slice(at, at + PASSAGES_AT_ONCE);

    // oxlint-disable-next-line no-await-in-loop -- one call at a time keeps within the model's rate limit
    const embeddings = await embedTexts(
      some.map(({ path, text }) => `${path.replace(/\.md$/iu, "")}\n\n${text}`),
      EMBED_MS,
    );

    for (const [index, part] of some.entries()) {
      const embedding = embeddings[index];

      if (embedding === undefined) {
        throw new Error("The model left a passage out");
      }

      passages.push({ ...part, embedding });
    }
  }

  return passages;
};

const keepUnlessOff = async (
  userId: string,
  notes: readonly { hash: string; path: string }[],
  passages: readonly NewPassage[],
) =>
  await db.transaction(async (tx) => {
    const [on] = await tx
      .select({ userId: meaning.userId })
      .from(meaning)
      .where(eq(meaning.userId, userId))
      .for("key share");

    if (on === undefined) {
      return false;
    }

    const paths = notes.map(({ path }) => path);

    await tx
      .delete(noteReading)
      .where(and(eq(noteReading.userId, userId), inArray(noteReading.path, paths)));
    await tx.insert(noteReading).values(notes.map(({ hash, path }) => ({ hash, path, userId })));

    for (let at = 0; at < passages.length; at += PASSAGES_AT_ONCE) {
      // oxlint-disable-next-line no-await-in-loop -- one transaction does one thing at a time
      await tx
        .insert(notePassage)
        .values(
          passages.slice(at, at + PASSAGES_AT_ONCE).map((passage) => ({ ...passage, userId })),
        );
    }

    return true;
  });

const readUnread = async (userId: string) => {
  const until = performance.now() + READING_MS;
  let goesOn = true;

  while (goesOn && performance.now() < until) {
    // oxlint-disable-next-line no-await-in-loop -- what is still unread follows from what was kept
    const unread = await unreadNotes(userId);

    const notes = unread.map(({ hash, path, text }) => ({
      hash: hash ?? "",
      path,
      text: text ?? "",
    }));

    const parts = notes.flatMap(({ path, text }) =>
      passagesOf(text).map((passage, position) => ({ path, position, text: passage })),
    );

    goesOn =
      // oxlint-disable-next-line no-await-in-loop -- the same
      notes.length > 0 && (await keepUnlessOff(userId, notes, await embedded(parts)));
  }
};

/**
 * Reads the notes that changed since they were last read, for a person who has search by meaning on.
 * Does nothing while another reading of theirs is on: that one goes on until none is left.
 */
export const readNotes = async (userId: string) => {
  if (!(await claim(userId))) {
    return;
  }

  let problem: string | null = null;

  try {
    await forgetGone(userId);
    await readUnread(userId);
  } catch (error) {
    if (!(error instanceof ModelRefusalError)) {
      throw error;
    }

    console.error({ event: "notes-not-read", ...errorFields(error) });
    problem = error.message;
  } finally {
    await release(userId, problem);
  }
};

/** Starts reading what changed, and answers without waiting for it. */
export const startReading = (userId: string) => {
  startBackground(async () => {
    await readNotes(userId);
  }, "read-notes");
};

const OFF = { notes: 0, on: false, problem: null, read: 0 } as const;

/**
 * Whether a person has search by meaning on, and how many of their notes are read as they are now.
 * Goes on with those that aren't.
 */
export const readingOverview = async (userId: string) => {
  const [on] = await db
    .select({ problem: meaning.problem })
    .from(meaning)
    .where(eq(meaning.userId, userId));

  if (on === undefined) {
    return OFF;
  }

  const [counted] = await db
    .select({ notes: count(), read: count(noteReading.path) })
    .from(vaultFile)
    .leftJoin(noteReading, and(SAME_NOTE, eq(noteReading.hash, vaultFile.hash)))
    .where(and(eq(vaultFile.userId, userId), IS_NOTE));

  const { notes, read } = counted ?? OFF;

  if (read < notes) {
    startReading(userId);
  }

  return { notes, on: true, problem: on.problem, read };
};

/** Off forgets everything that was read. */
export const turnMeaning = async (userId: string, on: boolean) => {
  if (on) {
    await db.insert(meaning).values({ userId }).onConflictDoNothing();
    startReading(userId);
  } else {
    await db.delete(meaning).where(eq(meaning.userId, userId));
  }
};
