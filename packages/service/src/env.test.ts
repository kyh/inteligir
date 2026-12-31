import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { z } from "zod";

import { ENV_KEYS, PLATFORM_ENV_KEYS, parseEnv } from "./env.ts";

const DATABASE_KEYS = ["TURSO_API_TOKEN", "TURSO_AUTH_TOKEN", "TURSO_DATABASE_URL", "TURSO_ORG"];

const turboSchema = z.object({
  globalEnv: z.array(z.string()),
  globalPassThroughEnv: z.array(z.string()),
});

const repoFile = (name: string) =>
  readFileSync(new URL(`../../../${name}`, import.meta.url), "utf-8");

const exampleKeys = (text: string) =>
  text.split("\n").flatMap((line) => {
    const key = /^(?:# )?(?<key>[A-Z][A-Z\d_]*)=/u.exec(line)?.groups?.key;

    return key === undefined ? [] : [key];
  });

const authUrl = (value: string) => parseEnv({ BETTER_AUTH_URL: value }).BETTER_AUTH_URL;

describe("env", () => {
  test("runs with nothing set, and reads a blank value as unset", () => {
    const blank = parseEnv({ OWNER_PASSWORD: "  ", VERCEL_URL: "" });

    assert.equal(blank.OWNER_PASSWORD, undefined);
    assert.equal(blank.VERCEL_URL, undefined);
    assert.deepEqual({ ...blank }, { ...blank, ...parseEnv({}) });
  });

  test("OWNER_PASSWORD: refused when short enough to guess", () => {
    assert.throws(() => parseEnv({ OWNER_PASSWORD: "hunter2" }), /12 characters/u);
    assert.equal(parseEnv({ OWNER_PASSWORD: " twelve chars " }).OWNER_PASSWORD, "twelve chars");
  });

  test("BETTER_AUTH_URL: blank is unset, a URL is its origin, anything else is refused", () => {
    assert.equal(parseEnv({}).BETTER_AUTH_URL, undefined);
    assert.equal(authUrl("  "), undefined);
    assert.equal(authUrl("http://localhost:3300/"), "http://localhost:3300");
    assert.equal(authUrl(" https://App.example.com:443/api/auth "), "https://app.example.com");
    assert.throws(() => authUrl("ftp://app.example.com"));
    assert.throws(() => authUrl("app.example.com"));
  });

  test("ACCOUNTS_ONLY_FOR: addresses in any case, or anyone when blank", () => {
    assert.equal(parseEnv({ ACCOUNTS_ONLY_FOR: " " }).ACCOUNTS_ONLY_FOR, undefined);
    assert.deepEqual(
      parseEnv({ ACCOUNTS_ONLY_FOR: "Ada@example.com, bo@example.com" }).ACCOUNTS_ONLY_FOR,
      new Set(["ada@example.com", "bo@example.com"]),
    );
  });

  test("PORT: digits only", () => {
    assert.equal(parseEnv({}).PORT, undefined);
    assert.equal(parseEnv({ PORT: " 3001 " }).PORT, "3001");
    assert.throws(() => parseEnv({ PORT: "http" }), /port number/u);
  });

  test("turbo.json's globalEnv and .env.example name every key the schema reads, and nothing else", () => {
    const keys = [...ENV_KEYS, ...DATABASE_KEYS].toSorted();
    const { globalEnv } = turboSchema.parse(JSON.parse(repoFile("turbo.json")));

    assert.deepEqual(globalEnv.toSorted(), keys);
    assert.deepEqual(exampleKeys(repoFile(".env.example")).toSorted(), keys);
  });

  test("turbo.json lets every platform key through to a task", () => {
    const turbo = turboSchema.parse(JSON.parse(repoFile("turbo.json")));
    const declared = new Set([...turbo.globalEnv, ...turbo.globalPassThroughEnv]);

    assert.deepEqual(
      PLATFORM_ENV_KEYS.filter((key) => !declared.has(key)),
      [],
    );
  });
});
