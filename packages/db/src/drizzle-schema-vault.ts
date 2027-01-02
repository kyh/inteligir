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
    .text({ enum: ["raindrop", "x"] })
    .notNull()
    .primaryKey(),
}));

/**
 * A bookmark found elsewhere, and whether the vault has it. `position` follows the order they were
 * made in. `post` is what the source told of it, null when only its page does, and once it is saved.
 * One made before its source was connected is `isOld`: it is saved and starts no workflow.
 */
export const bookmark = sqliteTable(
  "bookmark",
  (t) => ({
    attempts: t.integer().notNull().default(0),
    bookmarkedAt: t.integer({ mode: "timestamp_ms" }),
    externalId: t.text().notNull(),
    isOld: t.integer({ mode: "boolean" }).notNull().default(false),
    position: t.integer().primaryKey({ autoIncrement: true }),
    post: t.text({ mode: "json" }),
    savedAt: t.integer({ mode: "timestamp_ms" }),
    source: t.text({ enum: ["raindrop", "tiktok", "x"] }).notNull(),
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

/**
 * What happened, in the order it did, for workflows to act on. Rows are only ever added, and go after
 * 30 days. `path` is the note it was kept as, `body` what a webhook sent, and `origin` the webhook.
 */
export const event = sqliteTable(
  "event",
  (t) => ({
    position: t.integer().primaryKey({ autoIncrement: true }),
    happenedAt: t.integer({ mode: "timestamp_ms" }).notNull(),
    source: t.text({ enum: ["page", "raindrop", "tiktok", "webhook", "x"] }).notNull(),
    title: t.text().notNull(),
    origin: t.text(),
    path: t.text(),
    url: t.text(),
    body: t.text(),
  }),
  (table) => [
    index("event_source_idx").on(table.source, table.position),
    index("event_happened_idx").on(table.happenedAt),
  ],
);

/**
 * What a person wants done when something happens: `graph` is its steps and how they connect, as the
 * contract's `workflowGraphSchema` has them. `problem` is why the site turned it off.
 */
export const workflow = sqliteTable("workflow", (t) => ({
  id: t.text().notNull().primaryKey(),
  createdAt: t.integer({ mode: "timestamp_ms" }).notNull(),
  isOn: t.integer({ mode: "boolean" }).notNull().default(false),
  name: t.text().notNull(),
  problem: t.text(),
  graph: t.text({ mode: "json" }).notNull(),
}));

/**
 * One event taken through one workflow, on the steps as they were then. It is `waiting` until Vercel
 * Workflows has it. A trial says what it would do and changes nothing.
 */
export const workflowRun = sqliteTable(
  "workflow_run",
  (t) => ({
    id: t.text().notNull().primaryKey(),
    workflowId: t.text().notNull(),
    eventPosition: t.integer().notNull(),
    isTrial: t.integer({ mode: "boolean" }).notNull(),
    createdAt: t.integer({ mode: "timestamp_ms" }).notNull(),
    endedAt: t.integer({ mode: "timestamp_ms" }),
    state: t.text({ enum: ["done", "failed", "running", "undone", "waiting"] }).notNull(),
    problem: t.text(),
    graph: t.text({ mode: "json" }).notNull(),
  }),
  (table) => [
    index("workflow_run_workflow_idx").on(table.workflowId, table.createdAt),
    index("workflow_run_state_idx").on(table.state, table.createdAt),
  ],
);

/** A step a run took: what it answered, why, and what it did to which notes. */
export const workflowRunStep = sqliteTable(
  "workflow_run_step",
  (t) => ({
    runId: t.text().notNull(),
    stepId: t.text().notNull(),
    endedAt: t.integer({ mode: "timestamp_ms" }).notNull(),
    answer: t.text({ enum: ["no", "yes"] }),
    said: t.text().notNull(),
    did: t.text({ mode: "json" }).notNull(),
  }),
  (table) => [primaryKey({ columns: [table.runId, table.stepId] })],
);

/**
 * A note as it was before a run changed it, to put it back: `before` is null where there was none, and
 * `after` the hash of what the run left, null where it left none.
 */
export const workflowChange = sqliteTable(
  "workflow_change",
  (t) => ({
    position: t.integer().primaryKey({ autoIncrement: true }),
    runId: t.text().notNull(),
    stepId: t.text().notNull(),
    path: t.text().notNull(),
    after: t.text(),
    before: t.text(),
  }),
  (table) => [index("workflow_change_run_idx").on(table.runId, table.position)],
);

/** What workflows had the model do in a month, in millionths of a dollar. `month` is like `2027-01`. */
export const modelSpending = sqliteTable("model_spending", (t) => ({
  month: t.text().notNull().primaryKey(),
  micros: t.integer().notNull(),
}));
