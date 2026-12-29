import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { createORPCContext } from "../orpc.ts";
import { ownerCookie } from "../test-support/auth-requests.test-utils.ts";
import { dbSuiteSkip, startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";
import { signedInSession } from "../test-support/session.fixture.ts";

describe("createORPCContext", () => {
  test("reuses a supplied session, null included, instead of looking it up again", async () => {
    const headers = new Headers({ cookie: "better-auth.session_token=unreadable" });

    const signedIn = await createORPCContext({ headers, session: signedInSession });
    const signedOut = await createORPCContext({ headers, session: null });

    assert.strictEqual(signedIn.session, signedInSession);
    assert.strictEqual(signedOut.session, null);
  });

  test("is logged out, without the database, when the request carries no cookie", async () => {
    const { session } = await createORPCContext({ headers: new Headers() });

    assert.strictEqual(session, null);
  });
});

describe("createORPCContext session lookup", { skip: dbSuiteSkip }, () => {
  startFromEmptyDatabase();

  test("resolves the session the request's cookie names", async () => {
    const headers = new Headers({ cookie: await ownerCookie() });
    const { session } = await createORPCContext({ headers });

    assert.equal(session?.user.name, "Owner");
  });
});
