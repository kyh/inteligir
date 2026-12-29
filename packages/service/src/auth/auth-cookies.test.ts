import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { dbSuiteSkip, startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";
import { getAuth } from "./auth.ts";

describe("session cookie", { skip: dbSuiteSkip }, () => {
  startFromEmptyDatabase();

  test("is SameSite Lax or Strict, never None", async () => {
    const auth = await getAuth();
    const { authCookies } = await auth.$context;
    const sameSite = String(authCookies.sessionToken.attributes.sameSite).toLowerCase();

    assert.ok(
      sameSite === "lax" || sameSite === "strict",
      `session cookie sameSite must be lax or strict, got ${sameSite}`,
    );
  });
});
