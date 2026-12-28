import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import { user } from "./auth-schema.ts";

/**
 * The accounts that keep a vault here. The vault itself is on a disk of the account's own, which
 * outlives the account's row, so this names no user: housekeeping deletes the disk, then the row.
 */
export const vault = pgTable.withRLS("vault", {
  accountId: text("account_id").primaryKey(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** What saves pages into the vault from outside, and can do nothing else. */
export const vaultSaveKey = pgTable.withRLS(
  "vault_save_key",
  {
    accountId: text("account_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    hash: text("hash").notNull().unique(),
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    usedAt: timestamp("used_at"),
  },
  (table) => [index("vault_save_key_accountId_idx").on(table.accountId)],
);
