import { randomUUID } from "node:crypto";

import { deferred } from "@repo/contract/deferred";
import { agentEventSchema } from "@repo/contract/workspace/agent-events";
import { paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { agentThread, agentThreadEvent, agentTurn, agentUsage } from "@repo/db/agent-schema";
import { db } from "@repo/db/drizzle-client";
import { changeSet } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, count, eq, inArray, sql } from "drizzle-orm";
import assert from "node:assert/strict";
import { beforeEach, it, mock } from "node:test";
import { z } from "zod";

import {
  createFakeAgentPlatform,
  fakeAgentRuntime,
} from "../test-support/fake-agent-platform.test-utils.ts";
import type { FakeAgentPlatform } from "../test-support/fake-agent-platform.test-utils.ts";
import { personalWorkspace } from "../test-support/workspace.fixture.ts";
import { caughtUp, readStream, rowsOf } from "../test-support/thread-reads.test-utils.ts";
import { runAgentCron } from "../eve/agent-cron.ts";
import { mintWorkspaceId } from "../workspace/workspace-ids.ts";
import {
  cancelAgentTurn,
  deleteAgentThread,
  purgeRetiredThreads,
  sendToAgent,
} from "./agent-sessions.ts";
import { AgentPlatformError } from "./platform.ts";
import type { AgentRuntime } from "./runtime.ts";

const CREATE_NOTE = 'call create_note {"markdown":"Water the **garden**.","title":"Garden"}';

const HOUR_MS = 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * HOUR_MS;

const deleting = (id: string) => `call delete_files {"ids":["${id}"]}`;

const noteOf = (title: string) => ({
  blocks: [{ block: paragraph(randomUUID(), title), section: "note" as const }],
  parentId: null,
  id: mintWorkspaceId(Date.now()),
  savedAt: Date.now(),
  title,
});

let platform: FakeAgentPlatform;
let runtime: AgentRuntime;
let settled: () => Promise<void>;

beforeEach(() => {
  platform = createFakeAgentPlatform();
  ({ runtime, settled } = fakeAgentRuntime(platform));
});

type Workspace = Awaited<ReturnType<typeof personalWorkspace>>["workspace"];

const waitingSchema = z.object({ n: z.coerce.number() });

const sendsWaiting = async () => {
  const [waiting] = await db.execute(
    sql`select count(*) as n from pg_locks where locktype = 'advisory' and not granted and database = (select oid from pg_database where datname = current_database())`,
  );

  return waitingSchema.parse(waiting).n;
};

const keptOf = async (workspace: Workspace, threadId: string, lastEventId?: string) =>
  rowsOf(await readStream(await workspace.agent.events({ threadId }, { lastEventId }), caughtUp));

const rowCounts = async (threadId: string) => {
  const [events] = await db
    .select({ n: count() })
    .from(agentThreadEvent)
    .where(eq(agentThreadEvent.threadId, threadId));

  const [turns] = await db
    .select({ n: count() })
    .from(agentTurn)
    .where(eq(agentTurn.threadId, threadId));

  const [threads] = await db
    .select({ n: count() })
    .from(agentThread)
    .where(eq(agentThread.id, threadId));

  return { events: events?.n ?? 0, threads: threads?.n ?? 0, turns: turns?.n ?? 0 };
};

dbSuite("the built-in agent's conversations", () => {
  it("makes a note by a call directive as the turn, keeping the turn's events in order", async () => {
    const { accountId, workspace } = await personalWorkspace();

    const { status, threadId } = await sendToAgent(runtime, accountId, {
      opId: randomUUID(),
      text: CREATE_NOTE,
    });

    assert.strictEqual(status, "running");
    await platform.turnsSettled();

    const events = await keptOf(workspace, threadId);
    assert.deepStrictEqual(
      events.map(({ type }) => type),
      ["user.message", "agent.tool_use", "agent.tool_result", "agent.message", "turn.ended"],
    );
    assert.strictEqual(events.map(({ event }) => event).length, 5);
    assert.partialDeepStrictEqual(
      events.map(({ event }) => event),
      [
        { text: CREATE_NOTE, type: "user.message" },
        { input: { markdown: "Water the **garden**.", title: "Garden" }, name: "create_note" },
        { isError: false },
        { text: "Done: create_note", type: "agent.message" },
        { reason: "done", turn: 1, type: "turn.ended" },
      ],
    );

    const { files } = await workspace.files.list({});
    assert.strictEqual(files.length, 1);
    assert.partialDeepStrictEqual(files, [{ kind: "md", title: "Garden" }]);
    const [set] = await db.select().from(changeSet).where(eq(changeSet.threadId, threadId));
    assert.partialDeepStrictEqual(set, { accountId, turn: 1 });
    assert.notStrictEqual(set?.sealedAt, null);

    const { threads } = await workspace.agent.list({});
    assert.strictEqual(threads.length, 1);
    assert.partialDeepStrictEqual(threads, [{ id: threadId, status: "idle", title: CREATE_NOTE }]);
    const after = await keptOf(workspace, threadId, events[2]?.eventId);
    assert.deepStrictEqual(
      after.map(({ type }) => type),
      ["agent.message", "turn.ended"],
    );
  });

  it("keeps one row for a fact its hook was delivered twice", async () => {
    const { accountId } = await personalWorkspace();
    const { threadId } = await sendToAgent(runtime, accountId, { text: CREATE_NOTE });
    await platform.turnsSettled();
    const before = await rowCounts(threadId);
    assert.deepStrictEqual(before, { events: 5, threads: 1, turns: 1 });

    const sessionId = platform.sessionFor(threadId, 1);
    assert.notStrictEqual(sessionId, undefined);
    await platform.replayHooks(sessionId ?? "");
    assert.deepStrictEqual(await rowCounts(threadId), before);
  });

  it("sends a later message to the thread's session, once under its op id, numbering its turns", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { threadId } = await sendToAgent(runtime, accountId, { text: "Hello" });
    await platform.turnsSettled();
    const opId = randomUUID();
    await sendToAgent(runtime, accountId, { opId, text: "Again", threadId });
    await platform.turnsSettled();
    await sendToAgent(runtime, accountId, { opId, text: "Again", threadId });
    await platform.turnsSettled();

    const sessionId = platform.sessionFor(threadId, 1) ?? "";
    assert.deepStrictEqual(
      platform.session(sessionId).sent.map(({ text }) => text),
      ["Hello", "Again"],
    );
    const events = await keptOf(workspace, threadId);
    const ended = events.flatMap(({ event, type }) => (type === "turn.ended" ? [event] : []));
    assert.strictEqual(ended.length, 2);
    assert.partialDeepStrictEqual(ended, [{ turn: 1 }, { turn: 2 }]);
  });

  it("opens one thread for a first message sent twice under its op id", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const opId = randomUUID();
    const first = await sendToAgent(runtime, accountId, { opId, text: "Hello" });
    const again = await sendToAgent(runtime, accountId, { opId, text: "Hello" });
    await platform.turnsSettled();
    assert.strictEqual(again.threadId, first.threadId);
    const { threads } = await workspace.agent.list({});
    assert.strictEqual(threads.length, 1);
    assert.strictEqual(
      platform.session(platform.sessionFor(first.threadId, 1) ?? "").sent.length,
      1,
    );
  });

  it("makes one session for a thread's first message, its resend and another message sent while it is made", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const opId = randomUUID();
    const making = deferred();
    const made = deferred();

    const slow: AgentRuntime = {
      ...runtime,
      platform: {
        ...platform,
        createSession: async (caller) => {
          making.resolve();
          await made.promise;

          return await platform.createSession(caller);
        },
      },
    };

    const first = sendToAgent(slow, accountId, { opId, text: "long 300" });
    await making.promise;
    const resent = sendToAgent(slow, accountId, { opId, text: "long 300" });
    const other = sendToAgent(slow, accountId, { text: "And this too", threadId: opId });

    while ((await sendsWaiting()) < 2) {
      await db.execute(sql`select 1`);
    }

    made.resolve();
    assert.deepStrictEqual(await Promise.all([first, resent, other]), [
      { status: "running", threadId: opId },
      { status: "running", threadId: opId },
      { status: "running", threadId: opId },
    ]);
    await platform.turnsSettled();
    await settled();

    assert.strictEqual(platform.sessionFor(opId, 2), undefined);
    const session = platform.session(platform.sessionFor(opId, 1) ?? "");
    assert.strictEqual(session.ended, false);
    assert.deepStrictEqual(
      session.sent.map(({ text }) => text),
      ["long 300", "And this too"],
    );
    assert.partialDeepStrictEqual(await workspace.agent.list({}), { threads: [{ id: opId }] });
  });

  it("lists no thread for a first message eve never took, takes its resend, and drops one never resent an hour on", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const opId = randomUUID();
    const logged = mock.method(console, "error");

    const away: AgentRuntime = {
      ...runtime,
      platform: {
        ...platform,
        createSession: async () => {
          await Promise.resolve();
          throw new AgentPlatformError("unavailable", "eve is away");
        },
      },
    };

    await assert.rejects(sendToAgent(away, accountId, { text: "Hello" }), {
      code: "SERVICE_UNAVAILABLE",
      data: { reason: "unreachable" },
    });
    await assert.rejects(sendToAgent(away, accountId, { opId, text: "Hello again" }), {
      code: "SERVICE_UNAVAILABLE",
      data: { reason: "unreachable" },
    });
    logged.mock.restore();
    assert.deepStrictEqual(await workspace.agent.list({}), { cursor: null, threads: [] });

    assert.deepStrictEqual(await sendToAgent(runtime, accountId, { opId, text: "Hello again" }), {
      status: "running",
      threadId: opId,
    });
    await platform.turnsSettled();
    assert.partialDeepStrictEqual(await workspace.agent.list({}), { threads: [{ id: opId }] });

    const threadsOf = async () => {
      const rows = await db
        .select({ id: agentThread.id })
        .from(agentThread)
        .where(eq(agentThread.accountId, accountId));

      return rows.map(({ id }) => id);
    };

    const opened = await threadsOf();
    assert.strictEqual(opened.length, 2);
    await purgeRetiredThreads(runtime, Date.now() + HOUR_MS);
    assert.deepStrictEqual(await threadsOf(), [opId]);
  });

  it("stops a running turn, which ends cancelled and leaves its thread idle", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { threadId } = await sendToAgent(runtime, accountId, { text: "long 6000" });
    const stopped = await cancelAgentTurn(runtime, accountId, threadId);
    await platform.turnsSettled();

    assert.deepStrictEqual(stopped, { status: "idle", threadId });
    const events = await keptOf(workspace, threadId);
    assert.deepStrictEqual(
      events.map(({ type }) => type),
      ["user.message", "turn.ended"],
    );
    assert.partialDeepStrictEqual(events.at(-1)?.event, { reason: "cancelled", turn: 1 });
    const [turn] = await db.select().from(agentTurn).where(eq(agentTurn.threadId, threadId));
    assert.partialDeepStrictEqual(turn, { number: 1, outcome: "cancelled" });
  });

  it("joins a message sent while a turn runs to that turn, which reads it before replying", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { threadId } = await sendToAgent(runtime, accountId, { text: "long 300" });
    const joined = await sendToAgent(runtime, accountId, { text: "And this too", threadId });
    assert.deepStrictEqual(joined, { status: "running", threadId });
    await platform.turnsSettled();

    const turns = await db.select().from(agentTurn).where(eq(agentTurn.threadId, threadId));
    assert.strictEqual(turns.length, 1);
    assert.partialDeepStrictEqual(turns, [{ number: 1, outcome: "done" }]);
    const events = await keptOf(workspace, threadId);

    const said = events
      .map(({ event }) => agentEventSchema.parse(event))
      .flatMap((event) => (event.type === "user.message" ? [event.text] : []));

    assert.deepStrictEqual(said, ["long 300", "And this too"]);
    assert.deepStrictEqual(
      events.map(({ type }) => type),
      ["user.message", "user.message", "agent.message", "turn.ended"],
    );
    assert.partialDeepStrictEqual(events.at(-2)?.event, { text: "You said: And this too" });
    assert.partialDeepStrictEqual(events.at(-1)?.event, { reason: "done", turn: 1 });
  });

  it("hands the model the screen and time zone each message was sent from, for its own turn alone", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const screen = { fileId: mintWorkspaceId(Date.now()), surface: "file" as const };

    const sent = await sendToAgent(runtime, accountId, {
      text: "context",
      timeZone: "Asia/Tokyo",
      viewContext: screen,
    });

    await platform.turnsSettled();
    await sendToAgent(runtime, accountId, { text: "context", threadId: sent.threadId });
    await platform.turnsSettled();

    const events = await keptOf(workspace, sent.threadId);
    const replies = events.flatMap(({ event, type }) => (type === "agent.message" ? [event] : []));
    assert.deepStrictEqual(replies, [
      {
        text: `Sent from: ${JSON.stringify({ ...screen, timeZone: "Asia/Tokyo" })}`,
        type: "agent.message",
      },
      { text: "Sent from: nowhere", type: "agent.message" },
    ]);
  });

  it("brings back by Undo this turn and Undo this conversation the files its turns deleted", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const first = noteOf("First");
    const second = noteOf("Second");
    await workspace.files.create(first);
    await workspace.files.create(second);
    const { threadId } = await sendToAgent(runtime, accountId, { text: deleting(first.id) });
    await platform.turnsSettled();
    await sendToAgent(runtime, accountId, { text: deleting(second.id), threadId });
    await platform.turnsSettled();
    assert.partialDeepStrictEqual(await workspace.files.list({}), { files: [] });
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [1, 2] });

    assert.partialDeepStrictEqual(await workspace.agent.undo({ threadId, turn: 2 }), {
      reverted: [second.id],
    });
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [1] });
    assert.partialDeepStrictEqual(await workspace.agent.undo({ threadId }), {
      next: null,
      reverted: [first.id],
    });
    const { files } = await workspace.files.list({});
    assert.deepStrictEqual(files.map(({ id }) => id).toSorted(), [first.id, second.id].toSorted());
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [] });
  });

  it("starts the thread's next eve session once its session ended, numbering on", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { threadId } = await sendToAgent(runtime, accountId, { text: "Hello" });
    await platform.turnsSettled();
    await platform.expire(platform.sessionFor(threadId, 1) ?? "");
    await sendToAgent(runtime, accountId, { text: "Still there?", threadId });
    await platform.turnsSettled();

    const next = platform.sessionFor(threadId, 2);
    assert.notStrictEqual(next, undefined);
    assert.deepStrictEqual(
      platform.session(next ?? "").sent.map(({ text }) => text),
      ["Still there?"],
    );
    const events = await keptOf(workspace, threadId);
    assert.deepStrictEqual(
      events.map(({ eventId }) => eventId.split(":")[0]),
      ["1", "1", "1", "2", "2", "2"],
    );
    assert.partialDeepStrictEqual(events.at(-1)?.event, { turn: 2, type: "turn.ended" });
  });

  it("starts the thread's next eve session once its session is a week old, ending the old one", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { threadId } = await sendToAgent(runtime, accountId, { text: "Hello" });
    await platform.turnsSettled();
    await db
      .update(agentThread)
      .set({ eveSessionStartedAt: Date.now() - WEEK_MS })
      .where(and(eq(agentThread.accountId, accountId), eq(agentThread.id, threadId)));
    await sendToAgent(runtime, accountId, { text: "A week on", threadId });
    await platform.turnsSettled();
    await settled();

    assert.strictEqual(platform.session(platform.sessionFor(threadId, 1) ?? "").ended, true);
    const next = platform.sessionFor(threadId, 2) ?? "";
    assert.deepStrictEqual(
      platform.session(next).sent.map(({ text }) => text),
      ["A week on"],
    );
    const events = await keptOf(workspace, threadId);
    assert.partialDeepStrictEqual(events.at(-1)?.event, { reason: "done", turn: 2 });
  });

  it("hands over every message it answers when eve's answer to a new session is lost", async () => {
    const { accountId } = await personalWorkspace();
    const { threadId } = await sendToAgent(runtime, accountId, { text: "Hello" });
    await platform.turnsSettled();
    await platform.expire(platform.sessionFor(threadId, 1) ?? "");
    await db.update(agentUsage).set({ at: 0 }).where(eq(agentUsage.accountId, accountId));
    const logged = mock.method(console, "error");

    const lossy: AgentRuntime = {
      ...runtime,
      platform: {
        ...platform,
        createSession: async (...asked) => {
          await platform.createSession(...asked);
          throw new AgentPlatformError("unavailable", "the answer never came back");
        },
      },
    };

    const lost = { opId: randomUUID(), text: "First", threadId };
    await assert.rejects(sendToAgent(lossy, accountId, lost), { code: "SERVICE_UNAVAILABLE" });
    logged.mock.restore();
    await platform.turnsSettled();

    await sendToAgent(runtime, accountId, { opId: randomUUID(), text: "Second", threadId });
    await sendToAgent(runtime, accountId, lost);
    await platform.turnsSettled();

    assert.deepStrictEqual(
      platform.session(platform.sessionFor(threadId, 2) ?? "").sent.map(({ text }) => text),
      ["Second", "First"],
    );
    assert.strictEqual(platform.sessionFor(threadId, 3), undefined);
  });

  it("hands over a thread's first message sent again after another message opened its session", async () => {
    const { accountId } = await personalWorkspace();
    const opId = randomUUID();
    const logged = mock.method(console, "error");

    const away: AgentRuntime = {
      ...runtime,
      platform: {
        ...platform,
        createSession: async () => {
          await Promise.resolve();
          throw new AgentPlatformError("unavailable", "eve is away");
        },
      },
    };

    await assert.rejects(sendToAgent(away, accountId, { opId, text: "First" }), {
      code: "SERVICE_UNAVAILABLE",
    });
    logged.mock.restore();

    await sendToAgent(runtime, accountId, { text: "Second", threadId: opId });
    await sendToAgent(runtime, accountId, { opId, text: "First" });
    await platform.turnsSettled();

    assert.deepStrictEqual(
      platform.session(platform.sessionFor(opId, 1) ?? "").sent.map(({ text }) => text),
      ["Second", "First"],
    );
  });

  it("sends a message once when its session is made but the thread's record of it is lost", async () => {
    const { accountId } = await personalWorkspace();
    const opId = randomUUID();
    const logged = mock.method(console, "error");

    const lossy: AgentRuntime = {
      ...runtime,
      platform: {
        ...platform,
        send: async (...asked) => {
          await platform.send(...asked);
          throw new AgentPlatformError("unavailable", "the answer never came back");
        },
      },
    };

    await assert.rejects(sendToAgent(lossy, accountId, { opId, text: "First" }), {
      code: "SERVICE_UNAVAILABLE",
    });
    logged.mock.restore();
    await sendToAgent(runtime, accountId, { opId, text: "First" });
    await platform.turnsSettled();

    assert.deepStrictEqual(
      platform.session(platform.sessionFor(opId, 1) ?? "").sent.map(({ text }) => text),
      ["First"],
    );
  });

  it("moves a thread on when the session made for it ended before any message reached it", async () => {
    const { accountId } = await personalWorkspace();
    const opId = randomUUID();
    const logged = mock.method(console, "error");

    const mute: AgentRuntime = {
      ...runtime,
      platform: {
        ...platform,
        send: async () => {
          await Promise.resolve();
          throw new AgentPlatformError("unavailable", "eve is away");
        },
      },
    };

    await assert.rejects(sendToAgent(mute, accountId, { opId, text: "First" }), {
      code: "SERVICE_UNAVAILABLE",
    });
    logged.mock.restore();
    await platform.expire(platform.sessionFor(opId, 1) ?? "");

    await sendToAgent(runtime, accountId, { opId, text: "First" });
    await platform.turnsSettled();

    assert.deepStrictEqual(
      platform.session(platform.sessionFor(opId, 2) ?? "").sent.map(({ text }) => text),
      ["First"],
    );
  });

  it("reaches no other account's thread", async () => {
    const owner = await personalWorkspace();
    const other = await personalWorkspace();
    const { threadId } = await sendToAgent(runtime, owner.accountId, { text: "Mine" });
    await platform.turnsSettled();
    await assert.rejects(sendToAgent(runtime, other.accountId, { text: "Theirs", threadId }), {
      code: "NOT_FOUND",
    });
    await assert.rejects(other.workspace.agent.events({ threadId }), {
      code: "NOT_FOUND",
    });
    await assert.rejects(cancelAgentTurn(runtime, other.accountId, threadId), {
      code: "NOT_FOUND",
    });
    await assert.rejects(deleteAgentThread(runtime, other.accountId, threadId), {
      code: "NOT_FOUND",
    });
  });

  it("deletes a thread out of reach at once with what it said, ends its eve session, and keeps its id a week for the devices yet to ask", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { threadId } = await sendToAgent(runtime, accountId, { text: CREATE_NOTE });
    await platform.turnsSettled();
    assert.deepStrictEqual(await deleteAgentThread(runtime, accountId, threadId), {
      deleted: true,
    });
    assert.partialDeepStrictEqual(await workspace.agent.list({}), { threads: [] });
    await assert.rejects(workspace.agent.events({ threadId }), { code: "NOT_FOUND" });
    await assert.rejects(sendToAgent(runtime, accountId, { text: "Hi", threadId }), {
      code: "NOT_FOUND",
    });
    assert.partialDeepStrictEqual(await rowCounts(threadId), { events: 0, threads: 1 });

    await settled();
    assert.strictEqual(platform.session(platform.sessionFor(threadId, 1) ?? "").ended, true);
    const [tombstone] = await db.select().from(agentThread).where(eq(agentThread.id, threadId));
    assert.partialDeepStrictEqual(tombstone, { eveSessionId: null, title: "" });

    const deletedAt = tombstone?.deletedAt ?? 0;
    await purgeRetiredThreads(runtime, deletedAt + WEEK_MS);
    assert.partialDeepStrictEqual(await rowCounts(threadId), { threads: 1 });
    await purgeRetiredThreads(runtime, deletedAt + WEEK_MS + 1);
    assert.deepStrictEqual(await rowCounts(threadId), { events: 0, threads: 0, turns: 0 });
  });

  it("answers a delete sent again as the first while its tombstone stands, and an id it never held as not found", async () => {
    const { accountId } = await personalWorkspace();
    const { threadId } = await sendToAgent(runtime, accountId, { text: "Hello" });
    await platform.turnsSettled();
    assert.deepStrictEqual(await deleteAgentThread(runtime, accountId, threadId), {
      deleted: true,
    });
    assert.deepStrictEqual(await deleteAgentThread(runtime, accountId, threadId), {
      deleted: true,
    });
    await settled();
    await assert.rejects(deleteAgentThread(runtime, accountId, randomUUID()), {
      code: "NOT_FOUND",
    });
  });

  it("ends by the agent's cron a deleted thread's session that couldn't be ended then", async () => {
    const { accountId } = await personalWorkspace();
    const { threadId } = await sendToAgent(runtime, accountId, { text: "Hello" });
    await platform.turnsSettled();
    await deleteAgentThread(null, accountId, threadId);
    const sessionId = platform.sessionFor(threadId, 1) ?? "";
    assert.strictEqual(platform.session(sessionId).ended, false);

    const { threads } = await runAgentCron(runtime);
    assert.strictEqual(threads.failed, 0);
    assert.ok(threads.ended >= 1);
    assert.strictEqual(platform.session(sessionId).ended, true);
    assert.partialDeepStrictEqual(await rowCounts(threadId), { threads: 1 });
  });

  it("settles by the agent's cron a turn stranded open, idling its thread, sealing its set and keeping its end once", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { threadId } = await sendToAgent(runtime, accountId, { text: CREATE_NOTE });
    await platform.turnsSettled();
    const strandedAt = Date.now() - 2 * 60 * 60 * 1000;
    const turn = and(eq(agentTurn.threadId, threadId), eq(agentTurn.number, 1));
    await db
      .update(agentTurn)
      .set({ outcome: null, settledAt: null, startedAt: strandedAt })
      .where(turn);
    await db.update(agentThread).set({ status: "running" }).where(eq(agentThread.id, threadId));
    await db.update(changeSet).set({ sealedAt: null }).where(eq(changeSet.threadId, threadId));
    await db
      .delete(agentThreadEvent)
      .where(and(eq(agentThreadEvent.threadId, threadId), eq(agentThreadEvent.type, "turn.ended")));
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [] });
    const { head } = await workspace.changes({});

    const { turns } = await runAgentCron(runtime);
    assert.ok(turns.settled >= 1);
    assert.ok(turns.sealed >= 1);
    const [failed] = await db.select().from(agentTurn).where(turn);
    assert.partialDeepStrictEqual(failed, { outcome: "failed" });
    const { threads } = await workspace.agent.list({});
    assert.strictEqual(threads.length, 1);
    assert.partialDeepStrictEqual(threads, [{ id: threadId, status: "idle" }]);
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [1] });
    assert.partialDeepStrictEqual(await workspace.changes({ after: head }), {
      moved: { threads: [threadId] },
    });
    const ended = { reason: "failed", turn: 1, type: "turn.ended" };
    const kept = await keptOf(workspace, threadId);
    assert.deepStrictEqual(kept.at(-1)?.event, ended);

    await platform.replayHooks(platform.sessionFor(threadId, 1) ?? "");
    const again = await keptOf(workspace, threadId);
    assert.strictEqual(again.filter(({ type }) => type === "turn.ended").length, 1);
    assert.partialDeepStrictEqual(
      again.filter(({ type }) => type === "turn.ended"),
      [{ event: ended }],
    );
  });

  it("shows a thread running while a later turn runs, though the agent's cron settles an earlier one stranded open", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { threadId } = await sendToAgent(runtime, accountId, { text: "Hello" });
    await platform.turnsSettled();
    await db
      .update(agentTurn)
      .set({ outcome: null, settledAt: null, startedAt: Date.now() - 2 * HOUR_MS })
      .where(and(eq(agentTurn.threadId, threadId), eq(agentTurn.number, 1)));
    await sendToAgent(runtime, accountId, { text: "long 6000", threadId });

    const { turns } = await runAgentCron(runtime);
    assert.ok(turns.settled >= 1);
    assert.partialDeepStrictEqual(await workspace.agent.list({}), {
      threads: [{ id: threadId, status: "running" }],
    });

    await cancelAgentTurn(runtime, accountId, threadId);
    await platform.turnsSettled();
    assert.partialDeepStrictEqual(await workspace.agent.list({}), {
      threads: [{ id: threadId, status: "idle" }],
    });
  });

  it("tries a deleted thread whose session can't be ended after those not tried since, so it never starves them", async () => {
    const retiredThread = async (text: string) => {
      const { accountId } = await personalWorkspace();
      const { threadId } = await sendToAgent(runtime, accountId, { text });
      await platform.turnsSettled();
      await deleteAgentThread(null, accountId, threadId);

      return threadId;
    };

    const stuck = new Set<string>();
    const stuckThreads: string[] = [];

    for (const text of ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"]) {
      const threadId = await retiredThread(text);
      stuck.add(platform.sessionFor(threadId, 1) ?? "");
      stuckThreads.push(threadId);
    }

    const failing: AgentRuntime = {
      ...runtime,
      platform: {
        ...platform,
        end: async (caller, sessionId) => {
          if (stuck.has(sessionId)) {
            throw new Error("eve is away");
          }

          return await platform.end(caller, sessionId);
        },
      },
    };

    const allTried = async () => {
      const rows = await db
        .select({ triedAt: agentThread.purgeTriedAt })
        .from(agentThread)
        .where(inArray(agentThread.id, stuckThreads));

      return rows.every(({ triedAt }) => triedAt !== null);
    };

    while (!(await allTried())) {
      await runAgentCron(failing);
    }

    const later: string[] = [];

    for (const text of ["Nine", "Ten", "Eleven"]) {
      later.push(await retiredThread(text));
    }

    const second = await runAgentCron(failing);
    assert.partialDeepStrictEqual(second.threads, { ended: later.length });

    for (const threadId of later) {
      assert.strictEqual(platform.session(platform.sessionFor(threadId, 1) ?? "").ended, true);
    }
  });

  it("answers that the agent can't be reached while the deployment reaches no model", async () => {
    const { accountId } = await personalWorkspace();
    await assert.rejects(sendToAgent(null, accountId, { text: "Hello" }), {
      code: "SERVICE_UNAVAILABLE",
      data: { reason: "unreachable" },
    });
  });
});
