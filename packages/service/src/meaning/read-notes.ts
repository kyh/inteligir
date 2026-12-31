import { getVaultDb, isFirstRefused } from "@repo/db/drizzle-client";
import { meaning, notePassage, noteReading, vaultFile } from "@repo/db/drizzle-schema-vault";
import { and, count, desc, eq, isNotNull, isNull, lte, notInArray, or, sql } from "drizzle-orm";

import { startBackground } from "../background.ts";
import { errorFields } from "../log.ts";
import { embedTexts } from "./model.ts";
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

const PASSAGES_KEPT_AT_ONCE = 50;

const IS_NOTE = and(
  isNotNull(vaultFile.hash),
  isNotNull(vaultFile.text),
  sql`${vaultFile.name} like '%.md'`,
);

const claim = async (userId: string) => {
  const now = new Date();

  const rows = await getVaultDb(userId)
    .update(meaning)
    .set({ runningUntil: new Date(now.getTime() + LEASE_MS) })
    .where(or(isNull(meaning.runningUntil), lte(meaning.runningUntil, now)))
    .returning({ only: meaning.only });

  return rows.length > 0;
};

const release = async (userId: string, problem: string | null) => {
  await getVaultDb(userId).update(meaning).set({ problem, runningUntil: null });
};

const forgetGone = async (userId: string) => {
  const db = getVaultDb(userId);
  const held = db.select({ path: vaultFile.path }).from(vaultFile).where(IS_NOTE);

  await db.batch([
    db.delete(noteReading).where(notInArray(noteReading.path, held)),
    db.delete(notePassage).where(notInArray(notePassage.path, held)),
  ]);
};

const noteAt = async (userId: string, path: string) => {
  const [note] = await getVaultDb(userId)
    .select({ hash: vaultFile.hash, text: vaultFile.text })
    .from(vaultFile)
    .where(eq(vaultFile.path, path));

  return { hash: note?.hash ?? null, path, text: note?.text ?? "" };
};

const unreadNotes = async (userId: string) => {
  const unread = await getVaultDb(userId)
    .select({ path: vaultFile.path })
    .from(vaultFile)
    .leftJoin(noteReading, eq(noteReading.path, vaultFile.path))
    .where(and(IS_NOTE, sql`${noteReading.hash} is not ${vaultFile.hash}`))
    .orderBy(desc(vaultFile.modifiedAt))
    .limit(NOTES_AT_ONCE);

  // WARNING: each text is read on its own: Turso's server answers 10 MB at most.
  return await Promise.all(unread.map(async ({ path }) => await noteAt(userId, path)));
};

type NewPassage = typeof notePassage.$inferInsert;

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

const middleOf = (passages: readonly NewPassage[]) => {
  const [first, ...rest] = passages.map(({ embedding }) => embedding);

  if (first === undefined) {
    return null;
  }

  const sums = [...first];

  for (const embedding of rest) {
    for (const [index, value] of embedding.entries()) {
      sums[index] = (sums[index] ?? 0) + value;
    }
  }

  return sums.map((value) => value / passages.length);
};

const keepReading = async (
  userId: string,
  { hash, path }: { hash: string; path: string },
  passages: readonly NewPassage[],
) => {
  const db = getVaultDb(userId);

  const readAt = (at: string, middle: readonly number[] | null) => {
    // WARNING: this goes first in its batch and gives NULL, which the column refuses, once this was turned off.
    const row = { hash: sql`(select ${at} from ${meaning})`, middle };

    return db
      .insert(noteReading)
      .values({ ...row, path })
      .onConflictDoUpdate({ set: row, target: noteReading.path });
  };

  await db.batch([readAt("", null), db.delete(notePassage).where(eq(notePassage.path, path))]);

  for (let at = 0; at < passages.length; at += PASSAGES_KEPT_AT_ONCE) {
    // oxlint-disable-next-line no-await-in-loop -- a request holds only so much
    await db.batch([
      readAt("", null),
      db.insert(notePassage).values(passages.slice(at, at + PASSAGES_KEPT_AT_ONCE)),
    ]);
  }

  await db.batch([readAt(hash, middleOf(passages))]);
};

const keepReadings = async (
  userId: string,
  notes: readonly { hash: string; path: string }[],
  passages: readonly NewPassage[],
) => {
  try {
    for (const note of notes) {
      // oxlint-disable-next-line no-await-in-loop -- one after another leaves the database to the person
      await keepReading(
        userId,
        note,
        passages.filter(({ path }) => path === note.path),
      );
    }

    return true;
  } catch (error) {
    if (isFirstRefused(error)) {
      return false;
    }

    throw error;
  }
};

const readUnread = async (userId: string) => {
  const until = performance.now() + READING_MS;
  let goesOn = true;

  while (goesOn && performance.now() < until) {
    // oxlint-disable-next-line no-await-in-loop -- what is still unread follows from what was kept
    const unread = await unreadNotes(userId);

    const notes = unread.flatMap(({ hash, path, text }) =>
      hash === null ? [] : [{ hash, path, text }],
    );

    const parts = notes.flatMap(({ path, text }) =>
      passagesOf(text).map((passage, position) => ({ path, position, text: passage })),
    );

    goesOn =
      // oxlint-disable-next-line no-await-in-loop -- the same
      unread.length > 0 && (await keepReadings(userId, notes, await embedded(parts)));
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
  const db = getVaultDb(userId);
  const [on] = await db.select({ problem: meaning.problem }).from(meaning);

  if (on === undefined) {
    return OFF;
  }

  const [counted] = await db
    .select({ notes: count(), read: count(noteReading.path) })
    .from(vaultFile)
    .leftJoin(
      noteReading,
      and(eq(noteReading.path, vaultFile.path), eq(noteReading.hash, vaultFile.hash)),
    )
    .where(IS_NOTE);

  const { notes, read } = counted ?? OFF;

  if (read < notes) {
    startReading(userId);
  }

  return { notes, on: true, problem: on.problem, read };
};

/** Off forgets everything that was read. */
export const turnMeaning = async (userId: string, on: boolean) => {
  const db = getVaultDb(userId);

  if (on) {
    await db.insert(meaning).values({}).onConflictDoNothing();
    startReading(userId);
  } else {
    await db.batch([db.delete(meaning), db.delete(noteReading), db.delete(notePassage)]);
  }
};
