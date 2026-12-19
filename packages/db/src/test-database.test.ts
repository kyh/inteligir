import { sql } from "drizzle-orm";
import assert from "node:assert/strict";
import { test } from "node:test";
import { db } from "./drizzle-client.ts";
import { dbSuite, runDatabases } from "./test-database.ts";

dbSuite("a suite file's database", () => {
  test("is a clone of the run's template, its own", async () => {
    const databases = runDatabases();

    const [current] = await db.execute<{ name: string }>(
      sql`select current_database() as name`,
      "objects",
    );

    assert.strictEqual(current?.name.slice(0, databases?.prefix.length), databases?.prefix);
    assert.notStrictEqual(current?.name, databases?.template);
  });

  test("holds the extensions push applies before the schema", async () => {
    const [row] = await db.execute<{ folded: string; near: boolean }>(
      sql`select unaccent('Café') as folded, similarity('workspace', 'worksapce') > 0.3 as near`,
      "objects",
    );

    assert.deepStrictEqual(row, { folded: "Cafe", near: true });
  });
});
