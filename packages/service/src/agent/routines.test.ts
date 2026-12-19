import { randomUUID } from "node:crypto";

import { ROUTINE_RUNS_KEPT, ROUTINES_MAX } from "@repo/contract/workspace/routines";
import type { RoutineInput } from "@repo/contract/workspace/routines";
import { agentRoutine, agentThread } from "@repo/db/agent-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { and, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { beforeEach, it } from "node:test";

import { AGENT_TOOLS, callAgentTool } from "../eve/agent-tools.ts";
import type { WorkspacePrincipal } from "../workspace/workspace-principal.ts";
import {
  createFakeAgentPlatform,
  fakeAgentRuntime,
} from "../test-support/fake-agent-platform.test-utils.ts";
import type { FakeAgentPlatform } from "../test-support/fake-agent-platform.test-utils.ts";
import { personalWorkspace } from "../test-support/workspace.fixture.ts";
import { runDueRoutines, runRoutine } from "./routine-runs.ts";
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

dbSuite("routines", () => {
  it("saves a routine with its next run, and edits it in place", async () => {
    const { workspace } = await personalWorkspace();
    const input = weeklyRecap();

    const saved = await workspace.routines.save({ ...input, opId: randomUUID() });
    assert.strictEqual(saved.paused, false);
    assert.strictEqual(saved.lastRun, null);
    assert.ok(saved.nextRunAt !== null && saved.nextRunAt > Date.now());
    assert.strictEqual(new Date(saved.nextRunAt).getUTCDay(), 1);

    const edited = await workspace.routines.save({
      ...input,
      name: "Monday recap",
      opId: randomUUID(),
      when: { hours: 4, kind: "every" },
    });

    assert.strictEqual(edited.name, "Monday recap");
    assert.strictEqual(edited.createdAt, saved.createdAt);

    const { routines } = await workspace.routines.list();
    assert.deepStrictEqual(
      routines.map(({ name }) => name),
      ["Monday recap"],
    );
  });

  it("creates a routine the agent asks for with no id, once however often its call runs", async () => {
    const { accountId, workspace } = await personalWorkspace();

    const turn: WorkspacePrincipal = {
      accountId,
      actor: { kind: "agent", threadId: randomUUID(), turn: 1 },
    };

    const { id: _id, ...asked } = weeklyRecap({ timeZone: "America/New_York" });
    const call = { callId: "call_1", eveSessionId: "sess_A", input: asked };
    const first = await callAgentTool({ principal: turn }, saveRoutineTool(), call);
    const again = await callAgentTool({ principal: turn }, saveRoutineTool(), call);
    assert.strictEqual(first.kind, "ran");
    assert.deepStrictEqual(again, first);

    const { routines } = await workspace.routines.list();
    assert.deepStrictEqual(
      routines.map(({ name, timeZone }) => [name, timeZone]),
      [["Weekly recap", "America/New_York"]],
    );
  });

  it("refuses a routine past the account's cap", async () => {
    const { accountId, workspace } = await personalWorkspace();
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
        timeZone: "UTC",
        updatedAt: now,
        when: { hours: 1, kind: "every" as const },
      })),
    );

    await assert.rejects(workspace.routines.save({ ...weeklyRecap(), opId: randomUUID() }), {
      code: "PAYLOAD_TOO_LARGE",
    });
  });

  it("pauses a routine off the clock and resumes it on it, and removes it", async () => {
    const { workspace } = await personalWorkspace();
    const { id } = await workspace.routines.save({ ...weeklyRecap(), opId: randomUUID() });

    const paused = await workspace.routines.setPaused({ id, opId: randomUUID(), paused: true });
    assert.strictEqual(paused.nextRunAt, null);

    const resumed = await workspace.routines.setPaused({ id, opId: randomUUID(), paused: false });
    assert.ok(resumed.nextRunAt !== null);

    assert.deepStrictEqual(await workspace.routines.remove({ id, opId: randomUUID() }), {
      removed: true,
    });
    const left = await workspace.routines.list();
    assert.deepStrictEqual(left.routines, []);
  });

  it("starts a due routine once as a conversation named for it, and schedules the next", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { id } = await workspace.routines.save({ ...weeklyRecap(), opId: randomUUID() });
    const now = Date.now();
    await makeDue(accountId, id, now - MINUTE_MS);

    assert.deepStrictEqual(await runDueRoutines(runtime, now), { scheduled: 1 });
    assert.deepStrictEqual(await runDueRoutines(runtime, now), { scheduled: 0 });
    await platform.turnsSettled();

    const { routines } = await workspace.routines.list();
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

  it("names a run's conversation only while it is kept", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { id } = await workspace.routines.save({ ...weeklyRecap(), opId: randomUUID() });

    const started = await runRoutine(runtime, await recordOf(accountId, id), {
      at: Date.now(),
      trigger: "manual",
    });

    await platform.turnsSettled();
    assert.ok(started.threadId !== null);

    await workspace.agent.delete({ threadId: started.threadId });

    const { routines } = await workspace.routines.list();
    assert.partialDeepStrictEqual(routines, [{ lastRun: { status: "started", threadId: null } }]);
    assert.partialDeepStrictEqual(await workspace.routines.runs({ id }), {
      runs: [{ status: "started", threadId: null }],
    });
  });

  it("keeps a failed run when the agent is off, and only the latest runs", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { id } = await workspace.routines.save({ ...weeklyRecap(), opId: randomUUID() });
    await workspace.agent.setEnabled({ enabled: false, opId: randomUUID() });
    const record = await recordOf(accountId, id);

    const failed = await runRoutine(runtime, record, { at: Date.now(), trigger: "manual" });
    assert.strictEqual(failed.status, "failed");
    assert.match(failed.error ?? "", /The agent is off/u);

    for (let at = 1; at <= ROUTINE_RUNS_KEPT + 2; at += 1) {
      await runRoutine(runtime, record, { at: Date.now() + at, trigger: "manual" });
    }

    const { runs } = await workspace.routines.runs({ id });
    assert.strictEqual(runs.length, ROUTINE_RUNS_KEPT);
  });
});
