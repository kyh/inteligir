import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { setDatabaseEnv } from "./test-support/env.ts";
import { templatePlace, vaultPlace } from "./vault-url.ts";

describe("where a person's vault is", () => {
  beforeEach(() => {
    setDatabaseEnv("libsql://inteligir-acme.aws-us-east-1.turso.io", "acme");
  });

  it("is beside the site's own database at Turso, under a name Turso takes", () => {
    const { url } = vaultPlace("aB3");

    assert.match(url, /^libsql:\/\/inteligir-[\da-z]{20}-acme\.aws-us-east-1\.turso\.io$/u);
    assert.strictEqual(vaultPlace("aB3").url, url);
    assert.strictEqual(
      templatePlace().url,
      "libsql://inteligir-template-acme.aws-us-east-1.turso.io",
    );
  });

  it("is another for an id that differs only in case", () => {
    assert.notStrictEqual(vaultPlace("aB3").url, vaultPlace("ab3").url);
  });

  it("is a file beside the site's own", () => {
    setDatabaseEnv("file:../../packages/db/local.db", "");

    assert.match(vaultPlace("aB3").url, /^file:\.\.\/\.\.\/packages\/db\/local\.db-[\da-z]{20}$/u);
  });

  it("is nowhere in another organization, or under a name too long for a host", () => {
    setDatabaseEnv("libsql://inteligir-acme.turso.io", "other");
    assert.throws(() => vaultPlace("aB3"), /not a database in TURSO_ORG/u);

    setDatabaseEnv(`libsql://${"a".repeat(38)}-acme.turso.io`, "acme");
    assert.throws(() => templatePlace(), /too long/u);
  });
});
