import { createHash, randomBytes, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import type { SyncMode } from "./sync/obsidian-client.ts";

const SAVE_KEY_PREFIX = "save_";

const rowSchema = z.object({ value: z.string() });

const saveKeySchema = z.object({
  created_at: z.string(),
  id: z.string(),
  name: z.string(),
  used_at: z.string().nullable(),
});

const hashOf = (secret: string) => createHash("sha256").update(secret).digest("base64url");

/** What this server remembers of its own: a few values, and the keys that may save pages. */
export const openSettings = (file: string) => {
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS setting (name TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS save_key (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      hash TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      used_at TEXT
    ) STRICT;
  `);

  const read = (name: string) => {
    const row = db.prepare("SELECT value FROM setting WHERE name = ?").get(name);

    return row === undefined ? null : rowSchema.parse(row).value;
  };

  const write = (name: string, value: string) => {
    db.prepare("INSERT OR REPLACE INTO setting (name, value) VALUES (?, ?)").run(name, value);
  };

  return {
    /** Signs sessions. Made once and kept beside them, so there is no secret to set up. */
    authSecret() {
      const kept = read("auth-secret");

      if (kept !== null) {
        return kept;
      }

      const made = randomBytes(48).toString("base64url");
      write("auth-secret", made);

      return made;
    },

    close() {
      db.close();
    },

    createSaveKey(name: string) {
      const key = `${SAVE_KEY_PREFIX}${randomBytes(32).toString("base64url")}`;

      db.prepare("INSERT INTO save_key (id, name, hash, created_at) VALUES (?, ?, ?, ?)").run(
        randomUUID(),
        name,
        hashOf(key),
        new Date().toISOString(),
      );

      return key;
    },

    deleteSaveKey(id: string) {
      db.prepare("DELETE FROM save_key WHERE id = ?").run(id);
    },

    listSaveKeys: () =>
      db
        .prepare("SELECT id, name, created_at, used_at FROM save_key ORDER BY created_at")
        .all()
        .map((row) => saveKeySchema.parse(row)),

    /** Never writes to Obsidian until the person says so. */
    mode: (): SyncMode => (read("mode") === "two-way" ? "two-way" : "read-only"),

    setMode(mode: SyncMode) {
      write("mode", mode);
    },

    /** A setup code registers one passkey. A new code in its place registers one more. */
    setupCodeUsed: (code: string) => read("used-setup-code") === hashOf(code),

    useSetupCode(code: string) {
      write("used-setup-code", hashOf(code));
    },

    /** The name of the key, when it is one of ours. */
    useSaveKey(key: string) {
      const row = db
        .prepare("UPDATE save_key SET used_at = ? WHERE hash = ? RETURNING name AS value")
        .get(new Date().toISOString(), hashOf(key));

      return row === undefined ? null : rowSchema.parse(row).value;
    },
  };
};

export type Settings = ReturnType<typeof openSettings>;
