import { randomUUID } from "node:crypto";

import { agentEventSchema } from "@repo/contract/library/agent-events";
import { agentTurn, agentUsage } from "@repo/db/agent-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import { z } from "zod";
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import {
  createFakeAgentPlatform,
  fakeAgentRuntime,
} from "../test-support/fake-agent-platform.test-utils.ts";
import type { FakeAgentPlatform } from "../test-support/fake-agent-platform.test-utils.ts";
import { makeAccount, personalLibrary } from "../test-support/library.fixture.ts";
import { caughtUp, readStream, shownOf } from "../test-support/thread-reads.test-utils.ts";
import { costMicroUsdOf } from "./agent-model.ts";
import { deleteAgentThread, sendToAgent } from "./agent-sessions.ts";
import { threadOf } from "./agent-threads.ts";
import type { AgentRuntime } from "./runtime.ts";

const OWN_KEY = `sk-ant-api03-${"k".repeat(40)}`;

const CREATE_NOTE = 'call create_note {"markdown":"Water the garden.","title":"Garden"}';

let platform: FakeAgentPlatform;
let runtime: AgentRuntime;
let settled: () => Promise<void>;

beforeEach(() => {
  platform = createFakeAgentPlatform();
  ({ runtime, settled } = fakeAgentRuntime(platform));
});

type Library = Awaited<ReturnType<typeof personalLibrary>>["library"];

const shownIn = async (library: Library, threadId: string) =>
  shownOf(await readStream(await library.agent.events({ threadId }), caughtUp));

const turnIn = async (accountId: string, text: string) => {
  const { threadId } = await sendToAgent(runtime, accountId, { opId: randomUUID(), text });
  await platform.turnsSettled();

  return threadId;
};

const refusalWithReset = (code: string) =>
  z.object({ code: z.literal(code), data: z.object({ resetsAt: z.number() }) });

const capacityRefusal = z.object({
  code: z.literal("SERVICE_UNAVAILABLE"),
  data: z.object({ reason: z.literal("capacity"), resetsAt: z.number() }),
});

const refusalOf = async (sent: Promise<unknown>) => {
  try {
    await sent;
  } catch (error) {
    return error;
  }

  throw new Error("the send was let in");
};

describe("a model call's price", () => {
  it("prices fresh input, cache writes, cache reads and output each at their own rate", () => {
    assert.strictEqual(
      costMicroUsdOf({
        cacheReadTokens: 600,
        cacheWriteTokens: 100,
        inputTokens: 1000,
        outputTokens: 50,
      }),
      300 * 2 + 100 * 2.5 + 600 * 0.1 + 50 * 10,
    );
  });
});

dbSuite("the built-in agent's limits", () => {
  it("answers the allowance to a third send in a day, and its resend as it answered", async () => {
    const { accountId, library } = await personalLibrary();
    await turnIn(accountId, "Hello");
    const opId = randomUUID();
    const second = await sendToAgent(runtime, accountId, { opId, text: "Again" });
    await platform.turnsSettled();

    refusalWithReset("AGENT_BUDGET").parse(
      await refusalOf(sendToAgent(runtime, accountId, { text: "Once more" })),
    );
    assert.deepStrictEqual(await sendToAgent(runtime, accountId, { opId, text: "Again" }), second);
    assert.partialDeepStrictEqual(await library.agent.status(), { turnsLeft: 0 });
    const { threads } = await library.agent.list({});
    assert.strictEqual(threads.length, 2);
  });

  it("stops a turn begun past the day's turns before its first model call", async () => {
    const { accountId, library } = await personalLibrary();
    await turnIn(accountId, "Hello");
    const threadId = await turnIn(accountId, "Again");
    const row = await threadOf(accountId, threadId);
    const sessionId = row?.eveSessionId ?? "";
    await runtime.platform.send({ accountId, eveSessionNumber: 1, threadId }, sessionId, {
      text: CREATE_NOTE,
    });
    await platform.turnsSettled();

    const shown = await shownIn(library, threadId);
    assert.deepStrictEqual(shown.slice(-2), [
      { text: CREATE_NOTE, type: "user.message" },
      { reason: "allowance", turn: 2, type: "turn.ended" },
    ]);
    assert.partialDeepStrictEqual(await library.items.list({}), { items: [] });
    assert.partialDeepStrictEqual(await threadOf(accountId, threadId), { status: "idle" });
  });

  it("gives back none of the day's turns when a conversation is deleted", async () => {
    const { accountId } = await personalLibrary();
    await turnIn(accountId, "Hello");
    const threadId = await turnIn(accountId, "Again");
    await deleteAgentThread(runtime, accountId, threadId);
    await settled();

    await assert.rejects(sendToAgent(runtime, accountId, { text: "Once more" }), {
      code: "AGENT_BUDGET",
    });
  });

  it("stops a turn after the model call that passes the account's dollars", async () => {
    const { accountId, library } = await personalLibrary();
    const threadId = await turnIn(accountId, `${CREATE_NOTE}\ntokens 60000`);

    const shown = await shownIn(library, threadId);
    assert.deepStrictEqual(
      shown.map(({ type }) => type),
      ["user.message", "agent.tool_use", "agent.tool_result", "turn.ended"],
    );
    assert.deepStrictEqual(shown.at(-1), { reason: "budget", turn: 1, type: "turn.ended" });
    assert.partialDeepStrictEqual(await library.items.list({}), { items: [{ title: "Garden" }] });
    const [turn] = await db.select().from(agentTurn).where(eq(agentTurn.threadId, threadId));
    assert.partialDeepStrictEqual(turn, { outcome: "budget", stopReason: "budget" });
    await assert.rejects(sendToAgent(runtime, accountId, { text: "Hello" }), {
      code: "AGENT_BUDGET",
    });
    assert.partialDeepStrictEqual(await library.agent.status(), { turnsLeft: 0 });
  });

  it("charges the account no dollars for a model call on the person's own key, and lifts the day's turns", async () => {
    const { accountId, library } = await personalLibrary();
    await library.agent.setModelKey({ key: OWN_KEY });
    const threadId = await turnIn(accountId, `${CREATE_NOTE}\ntokens 60000`);

    const shown = await shownIn(library, threadId);
    assert.partialDeepStrictEqual(shown.at(-1), { reason: "done", type: "turn.ended" });

    const spent = await db
      .select({ cost: agentUsage.costMicroUsd, kind: agentUsage.kind })
      .from(agentUsage)
      .where(eq(agentUsage.accountId, accountId));

    assert.ok(spent.some(({ kind }) => kind === "model"));
    assert.strictEqual(
      spent.every(({ cost }) => cost === 0),
      true,
    );
    assert.partialDeepStrictEqual(await library.agent.status(), { turnsLeft: 199 });

    await library.agent.setModelKey({ key: null });
    assert.partialDeepStrictEqual(await library.agent.status(), { turnsLeft: 1 });
  });

  it("stops a turn at its 21st model call, after its 20th step", async () => {
    const { accountId, library } = await personalLibrary();
    const calls = Array.from({ length: 21 }, () => "call list_items {}").join("\n");
    const threadId = await turnIn(accountId, calls);

    const shown = await shownIn(library, threadId);
    assert.strictEqual(shown.filter(({ type }) => type === "agent.tool_result").length, 20);
    assert.deepStrictEqual(shown.at(-1), { reason: "steps", turn: 1, type: "turn.ended" });
    assert.ok(!shown.map((event) => agentEventSchema.parse(event).type).includes("agent.message"));
  });

  it("refuses every account's sends while every account's dollars are spent", async () => {
    const spender = await makeAccount();

    const spent = {
      accountId: spender,
      at: Date.now(),
      costMicroUsd: 5_000_000,
      eveSessionNumber: 1,
      index: 0,
      kind: "model",
      line: 0,
      threadId: randomUUID(),
    } as const;

    await db.insert(agentUsage).values(spent);

    try {
      const { accountId } = await personalLibrary();
      capacityRefusal.parse(await refusalOf(sendToAgent(runtime, accountId, { text: "Hello" })));
    } finally {
      await db.delete(agentUsage).where(eq(agentUsage.accountId, spender));
    }
  });
});
