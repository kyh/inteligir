import { randomUUID } from "node:crypto";

import { blankItemFields } from "@repo/contract/library/item-makes";
import { ROUTINE_RUNS_KEPT, ROUTINES_MAX } from "@repo/contract/library/routines";
import type { RoutineInput } from "@repo/contract/library/routines";
import { agentRoutine, agentThread } from "@repo/db/agent-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { and, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { beforeEach, it } from "node:test";

import { AGENT_TOOLS, callAgentTool } from "../eve/agent-tools.ts";
import type { LibraryPrincipal } from "../library/library-principal.ts";
import {
  createFakeAgentPlatform,
  fakeAgentRuntime,
} from "../test-support/fake-agent-platform.test-utils.ts";
import type { FakeAgentPlatform } from "../test-support/fake-agent-platform.test-utils.ts";
import { personalLibrary, seedItem } from "../test-support/library.fixture.ts";
import { routineMessage, runDueRoutines, runRoutine } from "./routine-runs.ts";
import { routineOf } from "./routines.ts";
import type { AgentRuntime } from "./runtime.ts";

const MINUTE_MS = 60_000;

let platform: FakeAgentPlatform;
let runtime: AgentRuntime;

beforeEach(() => {
  platform = createFakeAgentPlatform();
  ({ runtime } = fakeAgentRuntime(platform));
});

const weeklyRecap = (overrides: Partial<RoutineInput> = {}) =>
  ({
    id: randomUUID(),
    instruction: "Sum up what I saved this week in a note.",
    name: "Weekly recap",
    timeZone: "UTC",
    when: { days: [1], kind: "daily", time: "09:00" },
    ...overrides,
  }) satisfies RoutineInput;

const saveRoutineTool = () => {
  const tool = AGENT_TOOLS.find(({ name }) => name === "save_routine");
  assert.ok(tool);

  return tool;
};

const recordOf = async (accountId: string, id: string) => {
  const record = await routineOf(accountId, id);
  assert.ok(record);

  return record;
};

const makeDue = async (accountId: string, id: string, at: number) => {
  await db
    .update(agentRoutine)
    .set({ nextRunAt: at })
    .where(and(eq(agentRoutine.accountId, accountId), eq(agentRoutine.id, id)));
};

const linkSavedAt = async (accountId: string, savedAt: number) => {
  const { id } = await seedItem(accountId, {
    fields: {
      ...blankItemFields(savedAt),
      kind: "link",
      title: "A page",
      url: `https://example.com/${randomUUID()}`,
    },
  });

  return id;
};

dbSuite("routines", () => {
  it("saves a routine with its next run, and edits it in place", async () => {
    const { library } = await personalLibrary();
    const input = weeklyRecap();

    const saved = await library.routines.save({ ...input, opId: randomUUID() });
    assert.strictEqual(saved.paused, false);
    assert.strictEqual(saved.lastRun, null);
    assert.ok(saved.nextRunAt !== null && saved.nextRunAt > Date.now());
    assert.strictEqual(new Date(saved.nextRunAt).getUTCDay(), 1);

    const edited = await library.routines.save({
      ...input,
      name: "Monday recap",
      opId: randomUUID(),
      when: { hours: 4, kind: "every" },
    });

    assert.strictEqual(edited.name, "Monday recap");
    assert.strictEqual(edited.createdAt, saved.createdAt);

    const { routines } = await library.routines.list();
    assert.deepStrictEqual(
      routines.map(({ name }) => name),
      ["Monday recap"],
    );
  });

  it("creates a routine the agent asks for with no id, once however often its call runs", async () => {
    const { accountId, library } = await personalLibrary();

    const turn: LibraryPrincipal = {
      accountId,
      actor: { kind: "agent", threadId: randomUUID(), turn: 1 },
    };

    const { id: _id, ...asked } = weeklyRecap({ timeZone: "America/New_York" });
    const call = { callId: "call_1", eveSessionId: "sess_A", input: asked };
    const first = await callAgentTool({ principal: turn }, saveRoutineTool(), call);
    const again = await callAgentTool({ principal: turn }, saveRoutineTool(), call);
    assert.strictEqual(first.kind, "ran");
    assert.deepStrictEqual(again, first);

    const { routines } = await library.routines.list();
    assert.deepStrictEqual(
      routines.map(({ name, timeZone }) => [name, timeZone]),
      [["Weekly recap", "America/New_York"]],
    );
  });

  it("refuses a routine past the account's cap", async () => {
    const { accountId, library } = await personalLibrary();
    const now = Date.now();
    await db.insert(agentRoutine).values(
      Array.from({ length: ROUTINES_MAX }, (_, index) => ({
        accountId,
        createdAt: now + index,
        id: randomUUID(),
        instruction: "Do it.",
        name: `Routine ${String(index)}`,
        nextRunAt: null,
        paused: true,
        savesSeenThrough: now,
        timeZone: "UTC",
        updatedAt: now,
        when: { kind: "newSaves" as const },
      })),
    );

    await assert.rejects(library.routines.save({ ...weeklyRecap(), opId: randomUUID() }), {
      code: "PAYLOAD_TOO_LARGE",
    });
  });

  it("pauses a routine off the clock and resumes it on it, and removes it", async () => {
    const { library } = await personalLibrary();
    const { id } = await library.routines.save({ ...weeklyRecap(), opId: randomUUID() });

    const paused = await library.routines.setPaused({ id, opId: randomUUID(), paused: true });
    assert.strictEqual(paused.nextRunAt, null);

    const resumed = await library.routines.setPaused({ id, opId: randomUUID(), paused: false });
    assert.ok(resumed.nextRunAt !== null);

    assert.deepStrictEqual(await library.routines.remove({ id, opId: randomUUID() }), {
      removed: true,
    });
    const left = await library.routines.list();
    assert.deepStrictEqual(left.routines, []);
  });

  it("starts a due routine once as a conversation named for it, and schedules the next", async () => {
    const { accountId, library } = await personalLibrary();
    const { id } = await library.routines.save({ ...weeklyRecap(), opId: randomUUID() });
    const now = Date.now();
    await makeDue(accountId, id, now - MINUTE_MS);

    assert.deepStrictEqual(await runDueRoutines(runtime, now), { saves: 0, scheduled: 1 });
    assert.deepStrictEqual(await runDueRoutines(runtime, now), { saves: 0, scheduled: 0 });
    await platform.turnsSettled();

    const { routines } = await library.routines.list();
    const [listed] = routines;
    assert.ok(listed?.lastRun);
    assert.strictEqual(listed.lastRun.status, "started");
    assert.strictEqual(listed.lastRun.trigger, "schedule");
    assert.ok(listed.nextRunAt !== null && listed.nextRunAt > now);

    const { threadId } = listed.lastRun;
    assert.ok(threadId !== null);

    const [thread] = await db
      .select()
      .from(agentThread)
      .where(and(eq(agentThread.accountId, accountId), eq(agentThread.id, threadId)));

    assert.strictEqual(thread?.title, "Weekly recap");
  });

  it("runs a routine on new saves once they settle, naming them", async () => {
    const { accountId, library } = await personalLibrary();

    const { id } = await library.routines.save({
      ...weeklyRecap({ name: "File new saves", when: { kind: "newSaves" } }),
      opId: randomUUID(),
    });

    const now = Date.now();
    const settled = await linkSavedAt(accountId, now + MINUTE_MS);

    assert.deepStrictEqual(await runDueRoutines(runtime, now + 2 * MINUTE_MS), {
      saves: 0,
      scheduled: 0,
    });

    const later = now + 5 * MINUTE_MS;
    assert.deepStrictEqual(await runDueRoutines(runtime, later), { saves: 1, scheduled: 0 });
    assert.deepStrictEqual(await runDueRoutines(runtime, later), { saves: 0, scheduled: 0 });

    const record = await recordOf(accountId, id);
    assert.strictEqual(record.savesSeenThrough, now + MINUTE_MS);
    assert.match(
      routineMessage(record, { at: later, itemIds: [settled], trigger: "saves" }),
      new RegExp(`New saves to read \\(by id\\): ${settled}`, "u"),
    );
    await platform.turnsSettled();
  });

  it("keeps a failed run when the agent is off, and only the latest runs", async () => {
    const { accountId, library } = await personalLibrary();
    const { id } = await library.routines.save({ ...weeklyRecap(), opId: randomUUID() });
    await library.agent.setEnabled({ enabled: false, opId: randomUUID() });
    const record = await recordOf(accountId, id);

    const failed = await runRoutine(runtime, record, { at: Date.now(), trigger: "manual" });
    assert.strictEqual(failed.status, "failed");
    assert.match(failed.error ?? "", /The agent is off/u);

    for (let at = 1; at <= ROUTINE_RUNS_KEPT + 2; at += 1) {
      await runRoutine(runtime, record, { at: Date.now() + at, trigger: "manual" });
    }

    const { runs } = await library.routines.runs({ id });
    assert.strictEqual(runs.length, ROUTINE_RUNS_KEPT);
  });
});
