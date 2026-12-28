import { boolean, check, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

import { ownSchema } from "./own-schema.ts";

/** The site's one row. */
export const site = ownSchema.table(
  "site",
  {
    only: boolean("only").primaryKey().default(true),
    /** What every other secret comes from, made by the site itself the first time it needs one. */
    secret: text("secret").notNull(),
  },
  (table) => [check("site_only_check", sql`${table.only}`)],
);

/** What opens the vault, or only saves pages into it, with no sign-in. */
export const accessKey = ownSchema.table("access_key", {
  createdAt: timestamp("created_at").defaultNow().notNull(),
  hash: text("hash").notNull().unique(),
  id: text("id").primaryKey(),
  kind: text("kind", { enum: ["save", "vault"] }).notNull(),
  name: text("name").notNull(),
  usedAt: timestamp("used_at"),
});
