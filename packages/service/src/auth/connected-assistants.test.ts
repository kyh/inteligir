import { oauthClient } from "@repo/db/drizzle-schema-auth";
import { db } from "@repo/db/drizzle-client";
import { inArray } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ownerCookie, ownerId } from "../test-support/auth-requests.test-utils.ts";
import {
  connectAssistant,
  registerAssistant,
} from "../test-support/connector-grants.test-utils.ts";
import {
  disconnectAssistant,
  listAssistants,
  pruneUnnamedRegistrations,
} from "./connected-assistants.ts";
import { dbSuiteSkip, startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";

const FULL = "vault:read vault offline_access";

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

const disconnect = async (assistant: string) => {
  const owner = await ownerId();
  const assistants = await listAssistants(owner);
  await disconnectAssistant(owner, assistants.find(({ name }) => name === assistant)?.id ?? "");
};

describe("the assistants that registered", { skip: dbSuiteSkip }, () => {
  startFromEmptyDatabase();

  it("removes a registration nothing names a day on, and keeps one a grant names or a newer one", async () => {
    const cookie = await ownerCookie();
    const stale = await registerAssistant("Stale", "https://stale.example/callback");

    const { clientId: connected } = await connectAssistant("Connected", {
      allowed: FULL,
      cookie,
      scope: FULL,
    });

    const fresh = await registerAssistant("Fresh", "https://fresh.example/callback");
    await registeredDayAgo([stale, connected]);

    await pruneUnnamedRegistrations(Date.now());
    assert.deepStrictEqual(
      await registered([stale, connected, fresh]),
      new Set([connected, fresh]),
    );
  });

  it("removes a disconnected assistant's registration a day after the disconnect", async () => {
    const cookie = await ownerCookie();

    const { clientId } = await connectAssistant("Disconnected", {
      allowed: FULL,
      cookie,
      scope: FULL,
    });

    await registeredDayAgo([clientId]);
    await disconnect("Disconnected");

    await pruneUnnamedRegistrations(Date.now());
    assert.deepStrictEqual(await registered([clientId]), new Set([clientId]));
    await pruneUnnamedRegistrations(Date.now() + DAY_MS + 60_000);
    assert.deepStrictEqual(await registered([clientId]), new Set());
  });

  it("connects an assistant disconnected an hour ago again on the registration it kept", async () => {
    const cookie = await ownerCookie();

    const { clientId } = await connectAssistant("Reconnected", {
      allowed: FULL,
      cookie,
      scope: FULL,
    });

    await registeredDayAgo([clientId]);
    await disconnect("Reconnected");

    await pruneUnnamedRegistrations(Date.now() + HOUR_MS);

    const again = await connectAssistant("Reconnected", {
      allowed: FULL,
      cookie,
      registered: clientId,
      scope: FULL,
    });

    assert.strictEqual(again.clientId, clientId);
    const assistants = await listAssistants(await ownerId());
    assert.strictEqual(assistants.filter(({ name }) => name === "Reconnected").length, 1);
  });
});
