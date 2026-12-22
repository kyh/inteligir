import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { setSuiteEnv } from "../test-support/env.ts";

const DEPLOYMENT_HOST = "inteligir-a1b2c3d4e-team.vercel.app";

setSuiteEnv({ VERCEL_URL: DEPLOYMENT_HOST });

const { authPost, ORIGIN } = await import("../test-support/auth-requests.test-utils.ts");

const signInFrom = async (origin: string) =>
  (await authPost(
    "/sign-in/email-otp",
    { origin },
    { email: "nobody@example.test", otp: "000000" },
  )) satisfies Response;

dbSuite("a sign-in's origin", () => {
  describe("Better Auth", () => {
    it("takes a sign-in from the deployment's own address, as from the app's", async () => {
      for (const origin of [ORIGIN, `https://${DEPLOYMENT_HOST}`]) {
        const response = await signInFrom(origin);
        assert.strictEqual(response.status, 400);
      }
    });

    it("refuses a sign-in from another deployment's address", async () => {
      const response = await signInFrom("https://inteligir-other-team.vercel.app");
      assert.strictEqual(response.status, 403);
      assert.partialDeepStrictEqual(await response.json(), { code: "INVALID_ORIGIN" });
    });
  });
});
