import { sql } from "drizzle-orm";
import {
  check,
  customType,
  index,
  primaryKey,
  snakeCase,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

const sqliteTable = snakeCase.table;

/** How many numbers the model in the service's `model.ts` answers for a text. */
export const EMBEDDING_DIMENSIONS = 1536;

const embedding = customType<{ data: readonly number[]; driverData: Buffer }>({
  dataType: () => `F32_BLOB(${String(EMBEDDING_DIMENSIONS)})`,
  toDriver: (numbers) => Buffer.from(new Float32Array(numbers).buffer),
});

/**
 * A vault's one row. `revision` counts the changes to its files, so a device asks only for what came
 * after the last it has. A change is taken only at the revision it was made from: revisions are then
 * seen in the order they were given.
 */
export const vault = sqliteTable(
  "vault",
  (t) => ({
    only: t.integer({ mode: "boolean" }).primaryKey().default(true),
    revision: t.integer().notNull(),
  }),
  (table) => [check("vault_only_check", sql`${table.only} = 1`)],
);

/**
 * A file in the vault: `text`, or the `data` of an attachment. All three of `hash`,
 * `text` and `data` are null once it is deleted, and the row stays to tell the devices. SQLite's own
 * `lower` changes A to Z alone, so `name` is the path in lower case, and `folded` the text in lower
 * case, null where `lower` gives the same.
 */
export const vaultFile = sqliteTable(
  "vault_file",
  (t) => ({
    path: t.text().notNull().primaryKey(),
    name: t.text().notNull(),
    hash: t.text(),
    revision: t.integer().notNull(),
    bytes: t.integer().notNull(),
    modifiedAt: t.integer({ mode: "timestamp_ms" }).notNull(),
    // WARNING: these stay last: SQLite reads through a row's long values to reach the columns after them.
    text: t.text(),
    folded: t.text(),
    data: t.blob({ mode: "buffer" }),
  }),
  (table) => [
    uniqueIndex("vault_file_revision_idx").on(table.revision),
    // WARNING: two names that differ only in case are one file on a Mac, an iPhone and Windows.
    uniqueIndex("vault_file_name_idx")
      .on(table.name)
      .where(sql`${table.hash} is not null`),
    check(
      "vault_file_content_check",
      sql`(${table.text} is not null) + (${table.data} is not null) = (${table.hash} is not null)`,
    ),
  ],
);

/**
 * The bytes of attachments no file has yet, or has any more: a device uploads them in parts before the
 * change that names their hash, and a moved file is one deleted and another made. Kept for a day.
 */
export const vaultUpload = sqliteTable(
  "vault_upload",
  (t) => ({
    hash: t.text().notNull(),
    position: t.integer().notNull(),
    uploadedAt: t.integer({ mode: "timestamp_ms" }).notNull(),
    data: t.blob({ mode: "buffer" }).notNull(),
  }),
  (table) => [primaryKey({ columns: [table.hash, table.position] })],
);

/**
 * An account elsewhere whose bookmarks come into the vault. `account` is its name there, null until
 * its owner has let this site in. `sealed` is what opens it, encrypted with a key the site derives.
 */
export const connection = sqliteTable("connection", (t) => ({
  account: t.text(),
  checkedAt: t.integer({ mode: "timestamp_ms" }),
  problem: t.text(),
  sealed: t.text().notNull(),
  source: t
    .text({ enum: ["x"] })
    .notNull()
    .primaryKey(),
}));

/**
 * A bookmark found elsewhere, and whether the vault has it. `position` follows the order they were
 * made in. `post` is what the source told of it, null when only its page does, and once it is saved.
 */
export const bookmark = sqliteTable(
  "bookmark",
  (t) => ({
    attempts: t.integer().notNull().default(0),
    bookmarkedAt: t.integer({ mode: "timestamp_ms" }),
    externalId: t.text().notNull(),
    position: t.integer().primaryKey({ autoIncrement: true }),
    post: t.text({ mode: "json" }),
    savedAt: t.integer({ mode: "timestamp_ms" }),
    source: t.text({ enum: ["tiktok", "x"] }).notNull(),
    url: t.text().notNull(),
  }),
  (table) => [
    uniqueIndex("bookmark_source_idx").on(table.source, table.externalId),
    index("bookmark_waiting_idx")
      .on(table.attempts, table.position)
      .where(sql`${table.savedAt} is null`),
  ],
);

/**
 * One row while search by meaning is on. `runningUntil` is when a reading of the notes that is under
 * way gives way to another, and `problem` why the last one stopped, in words for whoever reads them.
 */
export const meaning = sqliteTable(
  "meaning",
  (t) => ({
    only: t.integer({ mode: "boolean" }).primaryKey().default(true),
    problem: t.text(),
    runningUntil: t.integer({ mode: "timestamp_ms" }),
  }),
  (table) => [check("meaning_only_check", sql`${table.only} = 1`)],
);

/**
 * A note read for its meaning, as it was at `hash`: empty while its passages are still being kept.
 * `middle` is the mean of their embeddings, null for a note with no text.
 */
export const noteReading = sqliteTable("note_reading", (t) => ({
  path: t.text().notNull().primaryKey(),
  hash: t.text().notNull(),
  middle: embedding(),
}));

/** A part of a note, and where its meaning lies. */
export const notePassage = sqliteTable(
  "note_passage",
  (t) => ({
    path: t.text().notNull(),
    position: t.integer().notNull(),
    embedding: embedding().notNull(),
    text: t.text().notNull(),
  }),
  (table) => [primaryKey({ columns: [table.path, table.position] })],
);
