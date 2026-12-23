import { randomUUID } from "node:crypto";

import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import type { RoutineInput } from "@repo/contract/workspace/routines";
import { BULK_FILES_MAX } from "@repo/contract/workspace/workspace-wire";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import { noteFixture, paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { agentTurn } from "@repo/db/agent-schema";
import { eq } from "drizzle-orm";

import { keepTurn, openThread } from "../agent/agent-threads.ts";
import {
  createFolder,
  workspaceAs,
  personalWorkspace,
  seedFile,
} from "../test-support/workspace.fixture.ts";
import { sealTurnSet } from "./turn-sets.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";

const NOTHING_LEFT = { kept: [], next: null, refused: [], reverted: [] };

const blocksOf = (lines: readonly string[]): BodyBlock[] =>
  lines.map((text) => ({ block: paragraph(randomUUID(), text), section: "note" }));

const noteOf = (lines: readonly string[], title = "") => ({
  blocks: blocksOf(lines),
  parentId: null,
  id: mintWorkspaceId(Date.now()),
  savedAt: Date.now(),
  title,
});

const routineNamed = (name: string) =>
  ({
    id: randomUUID(),
    instruction: "Sum up what I saved this week in a note.",
    name,
    opId: randomUUID(),
    timeZone: "UTC",
    when: { days: [1], kind: "daily", time: "09:00" },
  }) satisfies RoutineInput & { readonly opId: string };

const turnOf = (accountId: string, threadId: string, turn: number) => {
  const actor = { kind: "agent", threadId, turn } as const;

  return {
    end: async () => {
      await sealTurnSet(db, accountId, { threadId, turn }, Date.now());
    },
    workspace: workspaceAs({ accountId, actor }),
    writer: { accountId, actor },
  };
};

const codeOf = async (call: Promise<unknown>) => {
  try {
    await call;
  } catch (error) {
    if (isOrpcError(error)) {
      return error.code;
    }

    throw error;
  }

  throw new Error("the call wrote what the test expected it to refuse");
};

dbSuite("Undo of the built-in agent's turns", () => {
  it("names the turns Undo can take back, the person's writes in none, and undoes an ended turn once", async () => {
    const { accountId, workspace } = await personalWorkspace();
    await workspace.files.create(noteOf(["The person's."]));
    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);
    const made = noteOf(["Before."]);
    await turn.workspace.files.create(made);
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [] });
    assert.deepStrictEqual(await workspace.agent.undo({ threadId, turn: 1 }), NOTHING_LEFT);
    await turn.end();
    assert.strictEqual(await codeOf(turn.workspace.files.create(noteOf(["Late."]))), "FORBIDDEN");
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [1] });
    assert.deepStrictEqual(await workspace.agent.undo({ threadId, turn: 1 }), {
      ...NOTHING_LEFT,
      reverted: [made.id],
    });
    const { fields } = await workspace.files.row({ id: made.id });
    assert.notStrictEqual(fields.deletedAt, null);
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [] });
    assert.deepStrictEqual(await workspace.agent.undo({ threadId, turn: 1 }), NOTHING_LEFT);
    assert.deepStrictEqual(await workspace.agent.undo({ threadId }), NOTHING_LEFT);
    assert.strictEqual(
      await codeOf(workspace.agent.undo({ before: 2, threadId, turn: 1 })),
      "BAD_REQUEST",
    );
  });

  it("refuses a write after its turn settled though the turn wrote nothing before", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const threadId = randomUUID();
    await openThread(accountId, { id: threadId, now: Date.now(), title: "Late" });
    const at = { accountId, eveSessionNumber: 1, eveTurnId: "turn_late", threadId };
    await keepTurn(db, at, Date.now());
    await db
      .update(agentTurn)
      .set({ outcome: "done", settledAt: Date.now() })
      .where(eq(agentTurn.threadId, threadId));
    const turn = turnOf(accountId, threadId, 1);
    assert.strictEqual(await codeOf(turn.workspace.files.create(noteOf(["Late."]))), "FORBIDDEN");
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [] });
  });

  it("names the thread to every device once emptying Deleted takes its turn's last change", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = noteOf(["The person's."]);
    await workspace.files.create(made);
    const threadId = randomUUID();
    await openThread(accountId, { id: threadId, now: Date.now(), title: "Tidy up" });
    const turn = turnOf(accountId, threadId, 1);
    await turn.workspace.files.delete({ ids: [made.id] });
    await turn.end();
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [1] });
    const { head } = await workspace.changes({});
    await workspace.files.purge({ ids: [made.id] });
    const { moved } = await workspace.changes({ after: head });
    assert.deepStrictEqual(moved?.threads, [threadId]);
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [] });
  });

  it("takes back a conversation of more changes than one undo lands a batch at a time, whole turns each", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const perTurn = BULK_FILES_MAX / 2 + 1;
    const ids: string[] = [];

    for (let at = 0; at < 2 * perTurn; at += 1) {
      const seeded = await seedFile(accountId, {
        fields: noteFixture({ title: `Note ${String(at)}` }),
      });

      ids.push(seeded.id);
    }

    const [older, newer] = [ids.slice(0, perTurn), ids.slice(perTurn)];
    const threadId = randomUUID();

    for (const [at, batch] of [older, newer].entries()) {
      const turn = turnOf(accountId, threadId, at + 1);
      await turn.workspace.files.delete({ ids: batch });
      await turn.end();
    }

    assert.deepStrictEqual(await workspace.agent.undo({ threadId }), {
      ...NOTHING_LEFT,
      next: 2,
      reverted: newer.toSorted(),
    });
    assert.deepStrictEqual(await workspace.agent.undo({ before: 2, threadId }), {
      ...NOTHING_LEFT,
      reverted: older.toSorted(),
    });
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [] });
  });

  it("takes back a turn of more changes than a batch holds a write at a time, in one call", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const ids: string[] = [];

    for (let at = 0; at < 2 * BULK_FILES_MAX + 1; at += 1) {
      const seeded = await seedFile(accountId, {
        fields: noteFixture({ title: `Note ${String(at)}` }),
      });

      ids.push(seeded.id);
    }

    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);

    for (let at = 0; at < ids.length; at += BULK_FILES_MAX) {
      await turn.workspace.files.delete({ ids: ids.slice(at, at + BULK_FILES_MAX) });
    }

    await turn.end();

    const sorted = ids.toSorted();
    assert.deepStrictEqual(await workspace.agent.undo({ threadId, turn: 1 }), {
      ...NOTHING_LEFT,
      reverted: sorted,
    });

    const seqs = await Promise.all(
      [0, BULK_FILES_MAX - 1, BULK_FILES_MAX, 2 * BULK_FILES_MAX].map(async (at) => {
        const { seq } = await workspace.files.row({ id: sorted[at] ?? "" });

        return seq;
      }),
    );

    assert.strictEqual(new Set(seqs).size, 3);
    assert.deepStrictEqual(
      seqs,
      seqs.toSorted((a, b) => a - b),
    );
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [] });
  });

  it("answers an undo another file's link holds back in words that say so", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const url = "https://pages.example/held";
    const { file } = await workspace.files.saveLink({ url });
    const turn = turnOf(accountId, randomUUID(), 1);
    await turn.workspace.files.delete({ ids: [file.id] });
    await turn.end();
    await workspace.files.saveLink({ url });
    await assert.rejects(workspace.agent.undo({ threadId: turn.writer.actor.threadId, turn: 1 }), {
      code: "CONFLICT",
      defined: true,
      message: "Another file in your workspace already holds this link.",
    });
  });
});

dbSuite("Undo of what the agent changes beyond files", () => {
  it("puts back a turn's saved views and filing rules, unless the person changed them since", async () => {
    const { accountId, workspace } = await personalWorkspace();
    await workspace.agent.setRules({ rules: "Mine." });

    const { id: kept } = await workspace.views.save({
      view: { layout: "table", name: "Kept", source: { kind: "all" } },
    });

    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);

    const { id: made } = await turn.workspace.views.save({
      view: { layout: "table", name: "Made", source: { kind: "all" } },
    });

    await turn.workspace.views.remove({ id: kept });
    await turn.workspace.agent.setRules({ rules: "The agent's." });
    await turn.end();

    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [1] });
    await workspace.agent.undo({ threadId, turn: 1 });

    const { views } = await workspace.listing.scopes();
    assert.deepStrictEqual(
      views.map(({ id }) => id),
      [kept],
    );
    assert.notStrictEqual(made, kept);
    assert.deepStrictEqual(await workspace.agent.rules(), { rules: "Mine." });
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [] });

    const later = turnOf(accountId, threadId, 2);
    await later.workspace.agent.setRules({ rules: "Again." });
    await later.end();
    await workspace.agent.setRules({ rules: "Mine, since." });
    await workspace.agent.undo({ threadId, turn: 2 });
    assert.deepStrictEqual(await workspace.agent.rules(), { rules: "Mine, since." });
  });

  it("puts back a turn's property changes and the values they moved on every file", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = noteOf(["Task."]);
    await workspace.files.create(made);
    await workspace.write({
      fileId: made.id,
      ops: [{ key: "Points", op: "property", value: "3" }],
    });

    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);
    await turn.workspace.properties.save({
      name: "Points",
      property: { format: "number", name: "Score", type: "number" },
    });
    await turn.end();

    assert.partialDeepStrictEqual(await workspace.files.get({ id: made.id }), {
      fields: { properties: { Score: 3 } },
    });
    await workspace.agent.undo({ threadId, turn: 1 });

    assert.deepStrictEqual(await workspace.properties.list(), {
      properties: [{ name: "Points", type: "text" }],
    });
    assert.partialDeepStrictEqual(await workspace.files.get({ id: made.id }), {
      fields: { properties: { Points: "3" } },
    });
  });

  it("carries views and automations along with a property a turn renames, and puts them back", async () => {
    const { accountId, workspace } = await personalWorkspace();

    const stage = {
      name: "Stage",
      options: [{ color: "blue" as const, name: "Doing" }],
      type: "select" as const,
    };

    await workspace.properties.save({ name: "Stage", property: stage });
    await workspace.views.save({
      view: {
        columns: [{ property: "Stage" }],
        filter: {
          match: "all",
          rules: [{ on: { property: "Stage" }, op: "is", value: "Doing" }],
        },
        groupBy: { property: "Stage" },
        layout: "board",
        name: "Board",
        source: { kind: "all" },
      },
    });
    await workspace.automations.save({
      automation: {
        folderId: null,
        moveTo: null,
        name: "Start",
        paused: false,
        set: [{ property: "Waiting on" }],
        when: { is: "Doing", property: "Stage" },
      },
    });

    const mentions = async () => {
      const { views } = await workspace.listing.scopes();
      const { automations } = await workspace.automations.list();

      return {
        automation: automations[0]?.when,
        group: views[0]?.groupBy,
        rule: views[0]?.filter.rules[0],
      };
    };

    const before = await mentions();
    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);
    await turn.workspace.properties.save({
      name: "Stage",
      property: { ...stage, name: "Status", options: [{ color: "blue", name: "Under way" }] },
      renamedOptions: [{ from: "Doing", to: "Under way" }],
    });
    await turn.end();

    assert.deepStrictEqual(await mentions(), {
      automation: { is: "Under way", property: "Status" },
      group: { property: "Status" },
      rule: { on: { property: "Status" }, op: "is", value: "Under way" },
    });

    await workspace.agent.undo({ threadId, turn: 1 });
    assert.deepStrictEqual(await mentions(), before);
  });

  it("turns AI reading back on when the turn had turned it off", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);
    await turn.workspace.aiReading.setEnabled({ enabled: false, opId: randomUUID() });
    await turn.end();
    assert.deepStrictEqual(await workspace.aiReading.status(), { enabled: false });

    await workspace.agent.undo({ threadId, turn: 1 });
    assert.deepStrictEqual(await workspace.aiReading.status(), { enabled: true });
  });

  it("puts back a turn's routines, unless the person changed them since", async () => {
    const { accountId, workspace } = await personalWorkspace();

    const kept = await workspace.routines.save(routineNamed("Kept"));
    const gone = await workspace.routines.save(routineNamed("Gone"));
    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);
    await turn.workspace.routines.save(routineNamed("Made"));
    await turn.workspace.routines.save({ ...routineNamed("Renamed"), id: kept.id });
    await turn.workspace.routines.setPaused({ id: kept.id, opId: randomUUID(), paused: true });
    await turn.workspace.routines.remove({ id: gone.id, opId: randomUUID() });
    await turn.end();

    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [1] });
    await workspace.agent.undo({ threadId, turn: 1 });

    const { routines } = await workspace.routines.list();
    assert.deepStrictEqual(
      routines.map(({ id, name, paused }) => [id, name, paused]),
      [
        [kept.id, "Kept", false],
        [gone.id, "Gone", false],
      ],
    );
    assert.ok(routines.every(({ nextRunAt }) => nextRunAt !== null));

    const later = turnOf(accountId, threadId, 2);
    await later.workspace.routines.setPaused({ id: kept.id, opId: randomUUID(), paused: true });
    await later.end();
    await workspace.routines.save({ ...routineNamed("Mine, since"), id: kept.id });
    await workspace.agent.undo({ threadId, turn: 2 });

    const { routines: after } = await workspace.routines.list();
    assert.deepStrictEqual(
      after.filter(({ id }) => id === kept.id).map(({ name, paused }) => [name, paused]),
      [["Mine, since", true]],
    );
  });

  it("brings what a turn deleted forever back to Deleted, body and all", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = noteOf(["Keep me."], "Gone");
    await workspace.files.create(made);
    await workspace.files.delete({ ids: [made.id] });
    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);
    assert.deepStrictEqual(await turn.workspace.files.purge({ ids: [made.id] }), {
      missing: [],
      purged: [made.id],
    });
    await turn.end();
    assert.strictEqual(await codeOf(workspace.files.row({ id: made.id })), "NOT_FOUND");

    assert.deepStrictEqual(await workspace.agent.undo({ threadId, turn: 1 }), {
      ...NOTHING_LEFT,
      reverted: [made.id],
    });

    const back = await workspace.files.read({ id: made.id });
    assert.notStrictEqual(back.fields.deletedAt, null);
    assert.match(back.view.markdown, /Keep me\./u);
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [] });
  });

  it("brings back a folder a turn deleted, with what it held", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const folder = await createFolder(workspace, "Trips");
    const made = noteOf(["Pack."], "Rome");
    await workspace.files.create({ ...made, parentId: folder });
    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);
    const { deleted } = await turn.workspace.files.delete({ ids: [folder] });
    assert.deepStrictEqual(deleted, [folder, made.id]);
    await turn.end();

    const undone = await workspace.agent.undo({ threadId, turn: 1 });
    assert.deepStrictEqual(undone.reverted.toSorted(), [folder, made.id].toSorted());
    assert.partialDeepStrictEqual(await workspace.files.row({ id: made.id }), {
      fields: { deletedAt: null, parentId: folder },
    });
  });
});
