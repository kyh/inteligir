import * as authSchema from "@repo/db/drizzle-schema-auth";
import { getAuthTables } from "better-auth/db";
import { getColumns, is, Table } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { dbSuiteSkip, startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";
import { getAuth } from "./auth.ts";

const drizzleTables = new Map<string, Table>(
  Object.entries(authSchema).flatMap(([key, value]) => (is(value, Table) ? [[key, value]] : [])),
);

type AuthTable = ReturnType<typeof getAuthTables>[string];

const fieldNamesOf = (authTable: AuthTable) =>
  Object.entries(authTable.fields).map(([key, field]) => field.fieldName ?? key);

const tableOf = (authTable: AuthTable) => {
  const table = drizzleTables.get(authTable.modelName);

  if (table === undefined) {
    throw new Error(`no table is exported as ${authTable.modelName}`);
  }

  return table;
};

describe("the auth tables", { skip: dbSuiteSkip }, () => {
  startFromEmptyDatabase();

  it("hold every table and column Better Auth writes", async () => {
    const auth = await getAuth();
    const { explicitSchemaCheck } = await auth.$context;
    assert.notStrictEqual(explicitSchemaCheck, undefined, "the adapter registers a schema check");
    await explicitSchemaCheck?.();
  });

  it("declare no column Better Auth doesn't know, and agree on which are NOT NULL", async () => {
    const { options } = await getAuth();

    for (const [key, authTable] of Object.entries(getAuthTables(options))) {
      const columns = getColumns(tableOf(authTable));
      const known = new Set([...fieldNamesOf(authTable), "id"]);

      assert.deepStrictEqual(
        Object.keys(columns).filter((property) => !known.has(property)),
        [],
        key,
      );

      for (const [fieldKey, field] of Object.entries(authTable.fields)) {
        const fieldName = field.fieldName ?? fieldKey;
        assert.strictEqual(
          columns[fieldName]?.notNull,
          field.required === true,
          `${key}.${fieldName}`,
        );
      }
    }
  });
});
