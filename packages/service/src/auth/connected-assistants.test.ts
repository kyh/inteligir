import { oauthClient } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { inArray } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";

import { signUpUser, userIdOf } from "../test-support/auth-requests.test-utils.ts";
import {
  connectAssistant,
  registerAssistant,
} from "../test-support/connector-grants.test-utils.ts";
import {
  listAssistants,
  pruneUnnamedRegistrations,
  revokeAssistant,
} from "./connected-assistants.ts";

const FULL = "workspace:read workspace offline_access";

const HOUR_MS = 60 * 60 * 1000;

const DAY_MS = 24 * HOUR_MS;

const registered = async (clientIds: readonly string[]) => {
  const rows = await db
    .select({ clientId: oauthClient.clientId })
    .from(oauthClient)
    .where(inArray(oauthClient.clientId, [...clientIds]));

  return new Set(rows.map(({ clientId }) => clientId)) satisfies Set<string>;
};

const registeredDayAgo = async (clientIds: readonly string[]) => {
  await db
    .update(oauthClient)
    .set({ updatedAt: new Date(Date.now() - DAY_MS - 60_000) })
    .where(inArray(oauthClient.clientId, [...clientIds]));
};

dbSuite("what housekeeping forgets of the assistants that registered", () => {
  it("removes a registration nothing names a day on, and keeps one a grant names or a newer one", async () => {
    const { cookie } = await signUpUser("registrations-kept@example.test");
    const stale = await registerAssistant("Stale", "https://stale.example/callback");

    const { clientId: connected } = await connectAssistant("Connected", {
      allowed: FULL,
      cookie,
      scope: FULL,
    });

    const fresh = await registerAssistant("Fresh", "https://fresh.example/callback");
    await registeredDayAgo([stale, connected]);

    assert.strictEqual(await pruneUnnamedRegistrations(Date.now()), 1);
    assert.deepStrictEqual(
      await registered([stale, connected, fresh]),
      new Set([connected, fresh]),
    );
  });

  it("removes a disconnected assistant's registration a day after the disconnect", async () => {
    const { cookie } = await signUpUser("registrations-disconnected@example.test");
    const userId = await userIdOf(cookie);

    const { clientId } = await connectAssistant("Disconnected", {
      allowed: FULL,
      cookie,
      scope: FULL,
    });

    await registeredDayAgo([clientId]);
    const [grant] = await listAssistants(userId);
    assert.strictEqual(await revokeAssistant(userId, grant?.grantId ?? ""), true);

    await pruneUnnamedRegistrations(Date.now());
    assert.deepStrictEqual(await registered([clientId]), new Set([clientId]));
    await pruneUnnamedRegistrations(Date.now() + DAY_MS + 60_000);
    assert.deepStrictEqual(await registered([clientId]), new Set());
  });

  it("connects an assistant disconnected an hour ago again on the registration it kept", async () => {
    const { cookie } = await signUpUser("registrations-reconnected@example.test");
    const userId = await userIdOf(cookie);

    const { clientId } = await connectAssistant("Reconnected", {
      allowed: FULL,
      cookie,
      scope: FULL,
    });

    await registeredDayAgo([clientId]);
    const [grant] = await listAssistants(userId);
    assert.strictEqual(await revokeAssistant(userId, grant?.grantId ?? ""), true);

    await pruneUnnamedRegistrations(Date.now() + HOUR_MS);

    const again = await connectAssistant("Reconnected", {
      allowed: FULL,
      cookie,
      registered: clientId,
      scope: FULL,
    });

    assert.strictEqual(again.clientId, clientId);
    const assistants = await listAssistants(userId);
    assert.strictEqual(assistants.length, 1);
    assert.partialDeepStrictEqual(assistants, [{ clientName: "Reconnected" }]);
  });
});
