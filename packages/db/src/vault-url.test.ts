import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { setDatabaseEnv } from "./test-support/env.ts";
import { templatePlace, vaultPlace } from "./vault-url.ts";

describe("where a person's vault is", () => {
  beforeEach(() => {
    setDatabaseEnv("libsql://inteligir-acme.aws-us-east-1.turso.io", "acme");
  });

  it("is a database at Turso named after their username, where the site's own is", () => {
    assert.strictEqual(vaultPlace("ada").url, "libsql://inteligir-ada-acme.aws-us-east-1.turso.io");
    assert.strictEqual(
      templatePlace().url,
      "libsql://inteligir-template-acme.aws-us-east-1.turso.io",
    );
  });

  it("is a file beside the site's own", () => {
    setDatabaseEnv("file:../../packages/db/local.db", "");

    assert.strictEqual(vaultPlace("ada").url, "file:../../packages/db/local.db-ada");
  });

  it("is never the template, nor what SQLite keeps beside a file, nor under another kind of id", () => {
    for (const id of ["template", "wal", "aB3", "../ada", "ada-", "", "a".repeat(17)]) {
      assert.throws(() => vaultPlace(id), /No database is named after/u);
    }
  });

  it("is nowhere in another organization, or in one whose name leaves no room in a host", () => {
    setDatabaseEnv("libsql://inteligir-acme.turso.io", "other");
    assert.throws(() => vaultPlace("ada"), /not a database in TURSO_ORG/u);

    const long = "a".repeat(37);
    setDatabaseEnv(`libsql://inteligir-${long}.turso.io`, long);
    assert.throws(() => templatePlace(), /too long/u);
  });
});
