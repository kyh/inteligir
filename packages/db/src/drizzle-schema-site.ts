import { sql } from "drizzle-orm";
import { check, index, snakeCase } from "drizzle-orm/sqlite-core";

import { user } from "./drizzle-schema-auth.ts";
import { nowMs } from "./now-ms.ts";

const sqliteTable = snakeCase.table;

/** The site's one row. */
export const site = sqliteTable(
  "site",
  (t) => ({
    only: t.integer({ mode: "boolean" }).primaryKey().default(true),
    // WARNING: every other secret comes from this one: changing it signs out everyone and every assistant.
    secret: t.text().notNull(),
  }),
  (table) => [check("site_only_check", sql`${table.only} = 1`)],
);

/**
 * What opens a vault with no sign-in: a device that syncs it, an agent, an app that adds pages, or a
 * webhook's address.
 */
export const accessKey = sqliteTable(
  "access_key",
  (t) => ({
    createdAt: t.integer({ mode: "timestamp_ms" }).notNull().default(nowMs()),
    hash: t.text().notNull().unique(),
    id: t
      .text()
      .notNull()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    kind: t.text({ enum: ["hook", "save", "sync", "vault"] }).notNull(),
    name: t.text().notNull(),
    usedAt: t.integer({ mode: "timestamp_ms" }),
    userId: t
      .text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  }),
  (table) => [index("access_key_user_idx").on(table.userId)],
);

/** When a person's plugins are next looked at, and the lease that keeps two looks from overlapping. */
export const bookmarkRun = sqliteTable(
  "bookmark_run",
  (t) => ({
    dueAt: t.integer({ mode: "timestamp_ms" }).notNull(),
    runningUntil: t.integer({ mode: "timestamp_ms" }),
    userId: t
      .text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" })
      .primaryKey(),
  }),
  (table) => [index("bookmark_run_due_idx").on(table.dueAt)],
);
