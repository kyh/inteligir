import { sql } from "drizzle-orm";
import assert from "node:assert/strict";
import { test } from "node:test";
import { db } from "./drizzle-client.ts";
import { dbSuite } from "./test-database.ts";

dbSuite("the pushed schema", () => {
  test("turns row-level security on for every table", async () => {
    const open = await db.execute<{ relname: string }>(
      sql`
        select c.relname
        from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity
      `,
      "objects",
    );

    assert.deepStrictEqual(
      open.map((row) => row.relname),
      [],
    );
  });
});
