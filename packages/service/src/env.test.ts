import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";

import { ENV_KEYS, parseEnv } from "./env.ts";

const TURBO_ONLY = ["NODE_ENV"];
const EXAMPLE_ONLY = ["POSTGRES_URL_NON_POOLING"];

const turboSchema = z.object({ globalEnv: z.array(z.string()) });

const withoutComments = (jsonc: string) => jsonc.replaceAll(/^\s*\/\/.*$/gmu, "");

const repoFile = (name: string) =>
  readFileSync(new URL(`../../../${name}`, import.meta.url), "utf-8");

const exampleKeys = (text: string) =>
  text.split("\n").flatMap((line) => {
    const key = /^(?:# )?(?<key>[A-Z][A-Z\d_]*)=/u.exec(line)?.groups?.key;

    return key === undefined ? [] : [key];
  });

describe("env", () => {
  it("defaults what it may and leaves the rest unset", () => {
    const env = parseEnv({});
    assert.deepStrictEqual(env.MIN_CLIENT_BUILD, {
      major: 0,
      minor: 8,
      patch: 0,
      prerelease: false,
    });
    assert.strictEqual(env.WORKSPACE_STORAGE_CAP_BYTES, 1_073_741_824);
    assert.strictEqual(env.EMAIL_MODE, undefined);
    assert.strictEqual(env.RATE_LIMIT_DISABLED, false);
    assert.strictEqual(env.APP_URL, undefined);
    assert.strictEqual(env.POSTGRES_URL, undefined);
  });

  it("reads a blank secret as unset, so its feature stays off", () => {
    const blank = parseEnv({ BETTER_AUTH_SECRET: "", CRON_SECRET: "  ", RESEND_API_KEY: " " });
    assert.strictEqual(blank.CRON_SECRET, undefined);
    assert.strictEqual(blank.BETTER_AUTH_SECRET, undefined);
    assert.strictEqual(blank.RESEND_API_KEY, undefined);
    assert.strictEqual(parseEnv({ CRON_SECRET: "s3cret" }).CRON_SECRET, "s3cret");
  });

  it("runs the agent's mock model only off Vercel", () => {
    assert.strictEqual(parseEnv({ AGENT_MOCK_MODEL: "true" }).AGENT_MOCK_MODEL, true);
    assert.throws(() => parseEnv({ AGENT_MOCK_MODEL: "true", VERCEL: "1" }), /local runs/u);
    assert.strictEqual(parseEnv({ VERCEL: "1" }).AGENT_MOCK_MODEL, false);
  });

  it("keeps APP_URL to its origin", () => {
    assert.strictEqual(
      parseEnv({ APP_URL: "https://inteligir.vercel.app/workspace/" }).APP_URL,
      "https://inteligir.vercel.app",
    );
    assert.throws(() => parseEnv({ APP_URL: "ftp://inteligir.com" }));
  });

  it("takes a Postgres URL alone", () => {
    const url = "postgresql://postgres:postgres@127.0.0.1:54622/postgres";
    assert.strictEqual(parseEnv({ POSTGRES_URL: url }).POSTGRES_URL, url);
    assert.throws(() => parseEnv({ POSTGRES_URL: "mysql://127.0.0.1/db" }));
  });

  it("reads the build floor as a release version, and refuses anything else", () => {
    assert.deepStrictEqual(parseEnv({ MIN_CLIENT_BUILD: "0.9.1" }).MIN_CLIENT_BUILD, {
      major: 0,
      minor: 9,
      patch: 1,
      prerelease: false,
    });
    assert.throws(() => parseEnv({ MIN_CLIENT_BUILD: "0.9" }), /release version/u);
    assert.throws(() => parseEnv({ MIN_CLIENT_BUILD: "0.9.1-beta" }), /release version/u);
  });

  it("reads the storage cap as whole bytes past zero", () => {
    assert.strictEqual(
      parseEnv({ WORKSPACE_STORAGE_CAP_BYTES: "1048576" }).WORKSPACE_STORAGE_CAP_BYTES,
      1_048_576,
    );

    for (const spelled of ["0", "-1", "1GB", "1.5", "99999999999999999999"]) {
      assert.throws(() => parseEnv({ WORKSPACE_STORAGE_CAP_BYTES: spelled }));
    }
  });

  it("takes only the exact words for a flag", () => {
    assert.strictEqual(parseEnv({ RATE_LIMIT_DISABLED: "true" }).RATE_LIMIT_DISABLED, true);
    assert.strictEqual(parseEnv({ RATE_LIMIT_DISABLED: "false" }).RATE_LIMIT_DISABLED, false);

    for (const spelled of ["TRUE", "1", "yes"]) {
      assert.throws(() => parseEnv({ RATE_LIMIT_DISABLED: spelled }));
    }
  });

  it("sends through Resend only with its key and a sender, and knows no other mode", () => {
    assert.strictEqual(parseEnv({ EMAIL_MODE: "log" }).EMAIL_MODE, "log");
    assert.strictEqual(
      parseEnv({ EMAIL_FROM: "a <a@example.test>", EMAIL_MODE: "resend", RESEND_API_KEY: "re_1" })
        .EMAIL_MODE,
      "resend",
    );
    assert.throws(
      () => parseEnv({ EMAIL_FROM: "a <a@example.test>", EMAIL_MODE: "resend" }),
      /RESEND_API_KEY/u,
    );
    assert.throws(() => parseEnv({ EMAIL_MODE: "resend", RESEND_API_KEY: "re_1" }), /EMAIL_FROM/u);
    assert.throws(() => parseEnv({ EMAIL_MODE: "smtp" }));
  });

  it("is held to turbo.json's globalEnv and .env.example, key for key", () => {
    const { globalEnv } = turboSchema.parse(JSON.parse(withoutComments(repoFile("turbo.json"))));
    assert.deepStrictEqual(globalEnv.toSorted(), [...ENV_KEYS, ...TURBO_ONLY].toSorted());
    assert.deepStrictEqual(
      exampleKeys(repoFile(".env.example")).toSorted(),
      [...ENV_KEYS, ...EXAMPLE_ONLY].toSorted(),
    );
  });
});
