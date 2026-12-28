import { sql } from "drizzle-orm";
import { check, snakeCase } from "drizzle-orm/pg-core";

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
