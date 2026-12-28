import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseEnv } from "./env.ts";

describe("env", () => {
  it("runs with nothing set, and reads a blank as unset", () => {
    assert.strictEqual(parseEnv({}).OWNER_PASSWORD, undefined);
    assert.strictEqual(parseEnv({ OWNER_PASSWORD: "  " }).OWNER_PASSWORD, undefined);
    assert.strictEqual(parseEnv({ APP_URL: "" }).APP_URL, undefined);
  });

  it("refuses a password short enough to guess", () => {
    assert.throws(() => parseEnv({ OWNER_PASSWORD: "hunter2" }), /12 characters/u);
    assert.strictEqual(parseEnv({ OWNER_PASSWORD: "twelve chars" }).OWNER_PASSWORD, "twelve chars");
  });

  it("keeps APP_URL to its origin", () => {
    assert.strictEqual(
      parseEnv({ APP_URL: "https://vault.example.com/page/" }).APP_URL,
      "https://vault.example.com",
    );
    assert.throws(() => parseEnv({ APP_URL: "ftp://vault.example.com" }));
  });
});
