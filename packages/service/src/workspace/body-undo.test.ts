import { randomUUID } from "node:crypto";

import type { BodyBlock } from "@repo/contract/workspace/derive-item";
import { paragraph } from "@repo/contract/test-support/workspace-items.test-utils";
import { db } from "@repo/db/drizzle-client";
import { itemSearch } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";

import { workspaceAs, personalWorkspace } from "../test-support/workspace.fixture.ts";
import { sealTurnSet } from "./turn-sets.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";

const NOTHING_LEFT = { kept: [], next: null, refused: [], reverted: [] };

const line = (text: string) =>
  ({
    block: paragraph(randomUUID(), text),
    section: "note",
  }) satisfies BodyBlock;

const noteOf = (lines: readonly string[], title = "") => ({
  blocks: lines.map((text) => line(text)),
  parentId: null,
  id: mintWorkspaceId(Date.now()),
  savedAt: Date.now(),
  title,
});

const turnOf = (accountId: string, threadId: string, turn: number) => {
  const workspace = workspaceAs({ accountId, actor: { kind: "agent", threadId, turn } });

  return {
    edit: async (id: string, oldText: string, newText: string) =>
      await workspace.items.edit({ edits: [{ newText, oldText }], id }),
    end: async () => {
      await sealTurnSet(db, accountId, { threadId, turn }, Date.now());
    },
    workspace,
  };
};

type Workspace = Awaited<ReturnType<typeof personalWorkspace>>["workspace"];

const textsOf = async (workspace: Workspace, id: string) => {
  const { blocks } = await workspace.items.get({ id });

  return blocks.map(({ block }) =>
    "children" in block
      ? block.children.map((child) => ("text" in child ? child.text : "")).join("")
      : "",
  );
};

const searchTextOf = async (accountId: string, id: string) => {
  const [row] = await db
    .select({ text: itemSearch.text })
    .from(itemSearch)
    .where(and(eq(itemSearch.accountId, accountId), eq(itemSearch.itemId, id)));

  return row?.text;
};

dbSuite("Undo of the built-in agent's edits of a note", () => {
  it("takes a turn's edits back, fields and body together, its search text with them", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = noteOf(["Before."], "Plans");
    await workspace.items.create(made);
    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);
    await turn.workspace.items.organize({
      ids: [made.id],
      title: "Agent's plans",
    });
    await turn.edit(made.id, "Before.", "The agent's words.");
    await turn.edit(made.id, "The agent's words.", "The agent's second words.");
    await turn.end();
    assert.strictEqual(await searchTextOf(accountId, made.id), "The agent's second words.");

    assert.deepStrictEqual(await workspace.agent.undo({ threadId, turn: 1 }), {
      ...NOTHING_LEFT,
      reverted: [made.id],
    });
    const { blocks, fields } = await workspace.items.get({ id: made.id });
    assert.partialDeepStrictEqual(fields, { title: "Plans" });
    assert.deepStrictEqual(blocks, made.blocks);
    assert.strictEqual(await searchTextOf(accountId, made.id), "Before.");
  });

  it("restores the body as the person last saved it before the turn", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = noteOf(["Draft."]);
    await workspace.items.create(made);
    const saved = [...made.blocks, line("The person's second line.")];
    await workspace.items.saveBody({ baseVersion: 1, blocks: saved, id: made.id });
    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);
    await turn.edit(made.id, "Draft.", "The agent's draft.");
    await turn.end();

    await workspace.agent.undo({ threadId, turn: 1 });
    assert.partialDeepStrictEqual(await workspace.items.get({ id: made.id }), {
      blocks: saved,
      bodyVersion: 4,
    });
  });

  it("keeps a note the person saved since whole, and names it", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = noteOf(["Before."], "Plans");
    await workspace.items.create(made);
    const threadId = randomUUID();
    const turn = turnOf(accountId, threadId, 1);
    await turn.workspace.items.organize({ ids: [made.id], title: "Agent's plans" });
    await turn.edit(made.id, "Before.", "The agent's words.");
    await turn.end();
    const { blocks, bodyVersion } = await workspace.items.get({ id: made.id });
    await workspace.items.saveBody({
      baseVersion: bodyVersion,
      blocks: [...blocks, line("The person's words since.")],
      id: made.id,
    });

    assert.deepStrictEqual(await workspace.agent.undo({ threadId, turn: 1 }), {
      ...NOTHING_LEFT,
      kept: [made.id],
    });
    assert.deepStrictEqual(await textsOf(workspace, made.id), [
      "The agent's words.",
      "The person's words since.",
    ]);
    assert.partialDeepStrictEqual(await workspace.items.row({ id: made.id }), {
      fields: { title: "Agent's plans" },
    });
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [1] });
  });

  it("takes a conversation back newest first, each body through the turns that edited it", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const held = noteOf(["First."]);
    await workspace.items.create(held);
    const threadId = randomUUID();
    const first = turnOf(accountId, threadId, 1);
    const made = noteOf(["The agent's note."]);
    await first.workspace.items.create(made);
    await first.edit(held.id, "First.", "Second.");
    await first.end();
    const second = turnOf(accountId, threadId, 2);
    await second.edit(held.id, "Second.", "Third.");
    await second.edit(made.id, "The agent's note.", "The agent's note, written again.");
    await second.end();
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [1, 2] });

    assert.deepStrictEqual(await workspace.agent.undo({ threadId }), {
      ...NOTHING_LEFT,
      reverted: [held.id, made.id].toSorted(),
    });
    assert.deepStrictEqual(await textsOf(workspace, held.id), ["First."]);
    const { fields } = await workspace.items.row({ id: made.id });
    assert.notStrictEqual(fields.deletedAt, null);
    assert.deepStrictEqual(await workspace.agent.undoable({ threadId }), { turns: [] });
  });

  it("takes a body back through two turns undone one at a time, newest first", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const held = noteOf(["First."]);
    await workspace.items.create(held);
    const threadId = randomUUID();
    const first = turnOf(accountId, threadId, 1);
    await first.edit(held.id, "First.", "Second.");
    await first.end();
    const second = turnOf(accountId, threadId, 2);
    await second.edit(held.id, "Second.", "Third.");
    await second.end();

    assert.deepStrictEqual(await workspace.agent.undo({ threadId, turn: 2 }), {
      ...NOTHING_LEFT,
      reverted: [held.id],
    });
    assert.deepStrictEqual(await textsOf(workspace, held.id), ["Second."]);
    assert.deepStrictEqual(await workspace.agent.undo({ threadId, turn: 1 }), {
      ...NOTHING_LEFT,
      reverted: [held.id],
    });
    assert.deepStrictEqual(await textsOf(workspace, held.id), ["First."]);
  });

  it("keeps an older turn's body the person saved over between two undos", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const held = noteOf(["First."]);
    await workspace.items.create(held);
    const threadId = randomUUID();
    const first = turnOf(accountId, threadId, 1);
    await first.edit(held.id, "First.", "Second.");
    await first.end();
    const second = turnOf(accountId, threadId, 2);
    await second.edit(held.id, "Second.", "Third.");
    await second.end();
    await workspace.agent.undo({ threadId, turn: 2 });
    const { blocks, bodyVersion } = await workspace.items.get({ id: held.id });
    await workspace.items.saveBody({
      baseVersion: bodyVersion,
      blocks: [...blocks, line("The person's words since.")],
      id: held.id,
    });

    assert.deepStrictEqual(await workspace.agent.undo({ threadId, turn: 1 }), {
      ...NOTHING_LEFT,
      kept: [held.id],
    });
  });
});
