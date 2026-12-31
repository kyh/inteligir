import { sql } from "drizzle-orm";
import {
  check,
  customType,
  foreignKey,
  halfvec,
  index,
  primaryKey,
  snakeCase,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { user } from "./drizzle-schema-auth.ts";

const pgTable = snakeCase.table;

const userId = () =>
  text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

/** The site's one row. */
export const site = pgTable.withRLS(
  "site",
  (t) => ({
    only: t.boolean().primaryKey().default(true),
    // WARNING: every other secret comes from this one: changing it signs out the owner and every assistant.
    secret: t.text().notNull(),
  }),
  (table) => [check("site_only_check", sql`${table.only}`)],
);

/**
 * A person's vault. `revision` counts the changes to its files, so a device asks only for what came
 * after the last it has. A change holds this row's lock until it is through: revisions are then seen
 * in the order they were given.
 */
export const vault = pgTable.withRLS("vault", (t) => ({
  revision: t.bigint({ mode: "number" }).notNull().default(0),
  userId: userId().primaryKey(),
}));

/**
 * A file in a vault: `text`, or the bytes of an image a saved page brought. All three of `hash`,
 * `text` and `data` are null once it is deleted, and the row stays to tell the devices.
 */
export const vaultFile = pgTable.withRLS(
  "vault_file",
  (t) => ({
    bytes: t.integer().notNull(),
    data: bytea(),
    hash: t.text(),
    modifiedAt: t.timestamp({ withTimezone: true }).notNull(),
    path: t.text().notNull(),
    revision: t.bigint({ mode: "number" }).notNull(),
    text: t.text(),
    userId: userId(),
  }),
  (table) => [
    primaryKey({ columns: [table.userId, table.path] }),
    uniqueIndex("vault_file_revision_idx").on(table.userId, table.revision),
    // WARNING: two names that differ only in case are one file on a Mac, an iPhone and Windows.
    uniqueIndex("vault_file_name_idx")
      .on(table.userId, sql`lower(${table.path})`)
      .where(sql`${table.hash} is not null`),
    check(
      "vault_file_content_check",
      sql`num_nonnulls(${table.text}, ${table.data}) = num_nonnulls(${table.hash})`,
    ),
  ],
);

/** What opens a vault with no sign-in: a device that syncs it, an agent, or an app that adds pages. */
export const accessKey = pgTable.withRLS(
  "access_key",
  (t) => ({
    createdAt: t.timestamp({ withTimezone: true }).notNull().defaultNow(),
    hash: t.text().notNull().unique(),
    id: t.uuid().notNull().primaryKey().defaultRandom(),
    kind: t.text({ enum: ["save", "sync", "vault"] }).notNull(),
    name: t.text().notNull(),
    usedAt: t.timestamp({ withTimezone: true }),
    userId: userId(),
  }),
  (table) => [index("access_key_user_idx").on(table.userId)],
);

/**
 * An account elsewhere whose bookmarks come into the vault. `account` is its name there, null until
 * its owner has let this site in. `sealed` is what opens it, encrypted with a key the site derives.
 */
export const connection = pgTable.withRLS(
  "connection",
  (t) => ({
    account: t.text(),
    checkedAt: t.timestamp({ withTimezone: true }),
    problem: t.text(),
    sealed: t.text().notNull(),
    source: t.text({ enum: ["x"] }).notNull(),
    userId: userId(),
  }),
  (table) => [primaryKey({ columns: [table.userId, table.source] })],
);

/**
 * A bookmark found elsewhere, and whether the vault has it. `position` follows the order they were
 * made in. `post` is what the source told of it, null when only its page does, and once it is saved.
 */
export const bookmark = pgTable.withRLS(
  "bookmark",
  (t) => ({
    attempts: t.integer().notNull().default(0),
    bookmarkedAt: t.timestamp({ withTimezone: true }),
    externalId: t.text().notNull(),
    post: t.jsonb(),
    position: t.bigint({ mode: "number" }).notNull().generatedAlwaysAsIdentity(),
    savedAt: t.timestamp({ withTimezone: true }),
    source: t.text({ enum: ["tiktok", "x"] }).notNull(),
    url: t.text().notNull(),
    userId: userId(),
  }),
  (table) => [
    primaryKey({ columns: [table.userId, table.source, table.externalId] }),
    index("bookmark_waiting_idx")
      .on(table.userId, table.attempts, table.position)
      .where(sql`${table.savedAt} is null`),
  ],
);

/** When a person's bookmarks are next brought in, and the lease that keeps two runs from overlapping. */
export const bookmarkRun = pgTable.withRLS(
  "bookmark_run",
  (t) => ({
    dueAt: t.timestamp({ withTimezone: true }).notNull(),
    runningUntil: t.timestamp({ withTimezone: true }),
    userId: userId().primaryKey(),
  }),
  (table) => [index("bookmark_run_due_idx").on(table.dueAt)],
);

/**
 * A person who has search by meaning on, and the lease that keeps two readings of their notes from
 * overlapping. `problem` is why the last reading stopped, null when it got through.
 */
export const meaning = pgTable.withRLS("meaning", (t) => ({
  problem: t.text(),
  runningUntil: t.timestamp({ withTimezone: true }),
  userId: userId().primaryKey(),
}));

/** A note read for its meaning. It is read again once the file's hash is no longer this `hash`. */
export const noteReading = pgTable.withRLS(
  "note_reading",
  (t) => ({
    hash: t.text().notNull(),
    path: t.text().notNull(),
    userId: t
      .text()
      .notNull()
      .references(() => meaning.userId, { onDelete: "cascade" }),
  }),
  (table) => [primaryKey({ columns: [table.userId, table.path] })],
);

/** The numbers in an embedding, as the model in `packages/service/src/meaning/embed.ts` gives them. */
export const EMBEDDING_DIMENSIONS = 1536;

/**
 * A part of a note, and where its meaning lies. Searched whole, with no index over the embeddings: a
 * person has thousands of these, not millions, and an index would miss some.
 */
export const notePassage = pgTable.withRLS(
  "note_passage",
  (t) => ({
    embedding: halfvec({ dimensions: EMBEDDING_DIMENSIONS }).notNull(),
    path: t.text().notNull(),
    position: t.integer().notNull(),
    text: t.text().notNull(),
    userId: t.text().notNull(),
  }),
  (table) => [
    primaryKey({ columns: [table.userId, table.path, table.position] }),
    foreignKey({
      columns: [table.userId, table.path],
      foreignColumns: [noteReading.userId, noteReading.path],
    }).onDelete("cascade"),
  ],
);
