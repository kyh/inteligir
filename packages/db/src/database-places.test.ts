import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { sitePlace, templatePlace, vaultPlace } from "./database-places.ts";
import { setDatabaseEnv } from "./test-support/env.ts";

describe("where the databases are", () => {
  beforeEach(() => {
    setDatabaseEnv({ org: "acme" });
  });

  it("is at Turso, a person's named after their username", () => {
    assert.strictEqual(sitePlace().url, "libsql://inteligir-acme.aws-us-east-1.turso.io");
    assert.strictEqual(vaultPlace("ada").url, "libsql://inteligir-ada-acme.aws-us-east-1.turso.io");
    assert.strictEqual(
      templatePlace().url,
      "libsql://inteligir-template-acme.aws-us-east-1.turso.io",
    );
  });

  it("is a local file and those beside it, whatever is set for Turso", () => {
    setDatabaseEnv({ org: "acme", url: "file:../../packages/db/local.db" });

    assert.strictEqual(sitePlace().url, "file:../../packages/db/local.db");
    assert.strictEqual(vaultPlace("ada").url, "file:../../packages/db/local.db-ada");
  });

  it("is never the template, nor what SQLite keeps beside a file, nor under another kind of id", () => {
    for (const id of ["template", "wal", "aB3", "../ada", "ada-", "", "a".repeat(17)]) {
      assert.throws(() => vaultPlace(id), /No database is named after/u);
    }
  });

  it("is nowhere without an organization, or in one whose name leaves no room in a host", () => {
    setDatabaseEnv({ org: "" });
    assert.throws(() => sitePlace(), /Set TURSO_ORG/u);

    setDatabaseEnv({ org: "a".repeat(37) });
    assert.throws(() => templatePlace(), /too long/u);
  });
});
