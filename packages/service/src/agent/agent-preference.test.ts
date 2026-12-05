import { randomUUID } from "node:crypto";

import { agentPreference, agentUsage } from "@repo/db/agent-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { and, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { beforeEach, it } from "node:test";

import {
  createFakeAgentPlatform,
  fakeAgentRuntime,
} from "../test-support/fake-agent-platform.test-utils.ts";
import type { FakeAgentPlatform } from "../test-support/fake-agent-platform.test-utils.ts";
import { personalLibrary } from "../test-support/library.fixture.ts";
import { caughtUp, readStream, shownOf } from "../test-support/thread-reads.test-utils.ts";
import type { LibraryWriter } from "../library/library-store.ts";
import { filingRulesFor } from "./agent-preference.ts";
import { ownModelKey } from "./model-key.ts";
import { sendToAgent, setAgentEnabled } from "./agent-sessions.ts";
import { threadOf } from "./agent-threads.ts";
import type { AgentRuntime } from "./runtime.ts";

const CREATE_NOTE = 'call create_note {"markdown":"Water the garden.","title":"Garden"}';

let platform: FakeAgentPlatform;
let runtime: AgentRuntime;

beforeEach(() => {
  platform = createFakeAgentPlatform();
  ({ runtime } = fakeAgentRuntime(platform));
});

type Library = Awaited<ReturnType<typeof personalLibrary>>["library"];

const shownIn = async (library: Library, threadId: string) =>
  shownOf(await readStream(await library.agent.events({ threadId }), caughtUp));

const personOf = (accountId: string) =>
  ({ accountId, actor: { kind: "person" } }) satisfies LibraryWriter;

const turnsBooked = async (accountId: string) =>
  await db
    .select({ threadId: agentUsage.threadId })
    .from(agentUsage)
    .where(and(eq(agentUsage.accountId, accountId), eq(agentUsage.kind, "turn")));

dbSuite("the person's standing with the built-in agent", () => {
  it("keeps no filing rules until the person writes some, as written, and answers a resend as it did", async () => {
    const { accountId, library } = await personalLibrary();
    assert.deepStrictEqual(await library.agent.rules(), { rules: null });
    assert.strictEqual(await filingRulesFor(accountId), null);

    const first = { opId: randomUUID(), rules: "File birds under Birds.\n" };
    assert.deepStrictEqual(await library.agent.setRules(first), { rules: first.rules });
    assert.deepStrictEqual(await library.agent.rules(), { rules: first.rules });
    assert.strictEqual(await filingRulesFor(accountId), first.rules);

    await library.agent.setRules({ opId: randomUUID(), rules: "  \n" });
    assert.deepStrictEqual(await library.agent.rules(), { rules: "  \n" });
    assert.strictEqual(await filingRulesFor(accountId), null);
    assert.deepStrictEqual(await library.agent.setRules(first), { rules: first.rules });
    assert.deepStrictEqual(await library.agent.rules(), { rules: "  \n" });
    assert.partialDeepStrictEqual(await library.agent.status(), { enabled: true });
  });

  it("hands a turn the rules as they stand when it starts, and none while the page is blank", async () => {
    const { accountId, library } = await personalLibrary();
    const { threadId } = await sendToAgent(runtime, accountId, { text: "rules" });
    await platform.turnsSettled();
    await library.agent.setRules({ rules: "File birds under Birds." });
    await sendToAgent(runtime, accountId, { text: "rules", threadId });
    await platform.turnsSettled();

    const shown = await shownIn(library, threadId);
    const replies = shown.flatMap((event) => (event.type === "agent.message" ? [event.text] : []));
    assert.deepStrictEqual(replies, [
      "Filing rules: none",
      "Filing rules: File birds under Birds.",
    ]);
  });

  it("keeps the person's own key sealed, answers only its last four, and lets it go", async () => {
    const { accountId, library } = await personalLibrary();
    const key = `sk-ant-api03-${"x".repeat(36)}wxyz`;
    assert.deepStrictEqual(await library.agent.modelKey(), { hint: null });
    assert.deepStrictEqual(await library.agent.setModelKey({ key: ` ${key} ` }), {
      hint: "wxyz",
    });
    assert.deepStrictEqual(await library.agent.modelKey(), { hint: "wxyz" });
    assert.strictEqual(await ownModelKey(accountId), key);

    const [stored] = await db
      .select({ sealed: agentPreference.modelKey })
      .from(agentPreference)
      .where(eq(agentPreference.accountId, accountId));

    assert.ok(!(stored?.sealed ?? "").includes("sk-ant"));

    assert.deepStrictEqual(await library.agent.setModelKey({ key: null }), { hint: null });
    assert.strictEqual(await ownModelKey(accountId), null);
    await assert.rejects(library.agent.setModelKey({ key: "not-a-key" }), {
      code: "BAD_REQUEST",
    });
  });

  it("switches through its row, keeping the rules", async () => {
    const { library } = await personalLibrary();
    await library.agent.setRules({ rules: "Tag recipes cooking." });
    assert.deepStrictEqual(await library.agent.setEnabled({ enabled: false }), {
      enabled: false,
    });
    assert.partialDeepStrictEqual(await library.agent.status(), { enabled: false });
    assert.deepStrictEqual(await library.agent.setEnabled({ enabled: true }), {
      enabled: true,
    });
    assert.partialDeepStrictEqual(await library.agent.status(), { enabled: true });
    assert.deepStrictEqual(await library.agent.rules(), { rules: "Tag recipes cooking." });
  });

  it("stops the turn running when it goes off, refuses sends while off, its threads readable, and lets them in once on", async () => {
    const { accountId, library } = await personalLibrary();
    const { threadId } = await sendToAgent(runtime, accountId, { text: "long 6000" });
    assert.deepStrictEqual(
      await setAgentEnabled(runtime, personOf(accountId), { enabled: false, opId: randomUUID() }),
      { enabled: false },
    );
    await platform.turnsSettled();

    const shown = await shownIn(library, threadId);
    assert.partialDeepStrictEqual(shown.at(-1), {
      reason: "cancelled",
      turn: 1,
      type: "turn.ended",
    });
    assert.partialDeepStrictEqual(await threadOf(accountId, threadId), { status: "idle" });
    await assert.rejects(sendToAgent(runtime, accountId, { text: "Hello" }), {
      code: "SERVICE_UNAVAILABLE",
      data: { reason: "off" },
    });
    await assert.rejects(sendToAgent(runtime, accountId, { text: "Hello", threadId }), {
      code: "SERVICE_UNAVAILABLE",
      data: { reason: "off" },
    });
    assert.partialDeepStrictEqual(await library.agent.list({}), { threads: [{ id: threadId }] });

    await setAgentEnabled(runtime, personOf(accountId), { enabled: true });
    await sendToAgent(runtime, accountId, { text: CREATE_NOTE, threadId });
    await platform.turnsSettled();
    assert.partialDeepStrictEqual(await library.items.list({}), { items: [{ title: "Garden" }] });
  });

  it("stops a turn begun while off before its first model call, booking none of the day's turns", async () => {
    const { accountId, library } = await personalLibrary();
    const { threadId } = await sendToAgent(runtime, accountId, { text: "Hello" });
    await platform.turnsSettled();
    await setAgentEnabled(runtime, personOf(accountId), { enabled: false });
    const row = await threadOf(accountId, threadId);
    const sessionId = row?.eveSessionId ?? "";
    await runtime.platform.send({ accountId, eveSessionNumber: 1, threadId }, sessionId, {
      text: CREATE_NOTE,
    });
    await platform.turnsSettled();

    const shown = await shownIn(library, threadId);
    assert.deepStrictEqual(shown.slice(-2), [
      { text: CREATE_NOTE, type: "user.message" },
      { reason: "cancelled", turn: 2, type: "turn.ended" },
    ]);
    assert.partialDeepStrictEqual(await library.items.list({}), { items: [] });
    const booked = await turnsBooked(accountId);
    assert.strictEqual(booked.length, 1);
  });
});
