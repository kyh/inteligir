import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { protectedBase, publicBase } from "@repo/contract/base";
import { createRouterClient, implement } from "@orpc/server";
import { z } from "zod";

import { signedInSession } from "../test-support/session.fixture.ts";
import type { ORPCContext } from "../orpc.ts";
import { requireSession } from "../orpc.ts";

const testContract = {
  protectedQuery: protectedBase.input(z.object({ title: z.string().min(1) })).output(z.string()),
  publicQuery: publicBase.output(z.boolean()),
};

const os = implement(testContract).$context<ORPCContext>();
const authed = os.use(requireSession);

const testRouter = os.router({
  protectedQuery: authed.protectedQuery.handler(({ context }) => context.session.user.id),
  publicQuery: os.publicQuery.handler(({ context }) => context.session !== null),
});

describe("procedure authorization", () => {
  const signedIn = createRouterClient(testRouter, { context: { session: signedInSession } });
  const anonymous = createRouterClient(testRouter, { context: { session: null } });

  test("allows public access and passes authenticated sessions through", async () => {
    assert.equal(await signedIn.publicQuery(), true);
    assert.equal(await signedIn.protectedQuery({ title: "First" }), signedInSession.user.id);
    assert.equal(await anonymous.publicQuery(), false);
  });

  test("rejects unauthenticated callers before validating input", async () => {
    await assert.rejects(anonymous.protectedQuery({ title: "First" }), { code: "UNAUTHORIZED" });
    await assert.rejects(anonymous.protectedQuery({ title: "" }), { code: "UNAUTHORIZED" });
    await assert.rejects(signedIn.protectedQuery({ title: "" }), { code: "BAD_REQUEST" });
  });
});
