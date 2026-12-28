import { sql } from "drizzle-orm";
import { check, index, primaryKey, snakeCase } from "drizzle-orm/pg-core";

const pgTable = snakeCase.table;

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

/** What opens the vault, or only saves pages into it, with no sign-in. */
export const accessKey = pgTable.withRLS("access_key", (t) => ({
  createdAt: t.timestamp({ withTimezone: true }).notNull().defaultNow(),
  hash: t.text().notNull().unique(),
  id: t.uuid().notNull().primaryKey().defaultRandom(),
  kind: t.text({ enum: ["save", "vault"] }).notNull(),
  name: t.text().notNull(),
  usedAt: t.timestamp({ withTimezone: true }),
}));

/**
 * An account elsewhere whose bookmarks come into the vault. `account` is its name there, null until
 * its owner has let this site in. `sealed` is what opens it, encrypted with a key the site derives.
 */
export const connection = pgTable.withRLS("connection", (t) => ({
  account: t.text(),
  checkedAt: t.timestamp({ withTimezone: true }),
  problem: t.text(),
  sealed: t.text().notNull(),
  source: t.text({ enum: ["x"] }).primaryKey(),
}));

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
  }),
  (table) => [
    primaryKey({ columns: [table.source, table.externalId] }),
    index("bookmark_waiting_idx")
      .on(table.attempts, table.position)
      .where(sql`${table.savedAt} is null`),
  ],
);

/** The one row that says when bookmarks were last brought in, so two runs never overlap. */
export const bookmarkRun = pgTable.withRLS(
  "bookmark_run",
  (t) => ({
    dueAt: t.timestamp({ withTimezone: true }).notNull(),
    only: t.boolean().primaryKey().default(true),
    runningUntil: t.timestamp({ withTimezone: true }),
  }),
  (table) => [check("bookmark_run_only_check", sql`${table.only}`)],
);
