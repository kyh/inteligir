import { randomUUID } from "node:crypto";

import type { BodyBlock } from "@repo/contract/workspace/derive-item";
import { paragraph } from "@repo/contract/test-support/workspace-items.test-utils";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { workspaceAs, personalWorkspace } from "../test-support/workspace.fixture.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";

type Workspace = ReturnType<typeof workspaceAs>;

const untitledNote = (...texts: string[]) => ({
  blocks: texts.map(
    (text) =>
      ({
        block: paragraph(randomUUID(), text),
        section: "note",
      }) satisfies BodyBlock,
  ),
  parentId: null,
  id: mintWorkspaceId(Date.now()),
  savedAt: Date.now(),
  title: "",
});

const agentOf = (accountId: string) =>
  workspaceAs({ accountId, actor: { kind: "agent", threadId: randomUUID(), turn: 1 } });

const linkedBy = async (workspace: Workspace, accountId: string, title: string) => {
  const hub = untitledNote("Links go here.");
  await workspace.items.create(hub);
  await agentOf(accountId).items.edit({
    edits: [{ newText: `See [[${title}]].`, oldText: "Links go here." }],
    id: hub.id,
  });
  const { blocks } = await workspace.items.get({ id: hub.id });
  const [first] = blocks;

  return first !== undefined && "children" in first.block ? first.block.children : [];
};

const mention = (itemId: string, value: string) => ({
  children: [{ text: "" }],
  key: itemId,
  type: "mention",
  value,
});

dbSuite("a [[Title]] written from outside the editor", () => {
  it("reaches a link saved with no title by the name of its address that read_item answers", async () => {
    const { accountId, workspace } = await personalWorkspace();

    const { item: link } = await workspace.items.saveLink({
      url: "https://example.com/notes/quarterly-review",
    });

    const { fields } = await workspace.items.read({ id: link.id });
    assert.strictEqual(link.fields.title, "");
    assert.notStrictEqual(fields.title, "");

    assert.deepStrictEqual(await linkedBy(workspace, accountId, fields.title), [
      { text: "See " },
      mention(link.id, fields.title),
      { text: "." },
    ]);
  });

  it("reaches a note with no title by its first words, and follows them as they change", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = untitledNote("Garden plans for spring", "Tomatoes by the fence.");
    await workspace.items.create(made);
    const { fields } = await workspace.items.read({ id: made.id });
    assert.strictEqual(fields.title, "Garden plans for spring");

    assert.deepStrictEqual(await linkedBy(workspace, accountId, "garden plans for spring"), [
      { text: "See " },
      mention(made.id, "Garden plans for spring"),
      { text: "." },
    ]);

    await agentOf(accountId).items.edit({
      edits: [{ newText: "Garden plans for autumn", oldText: "Garden plans for spring" }],
      id: made.id,
    });
    assert.deepStrictEqual(await linkedBy(workspace, accountId, "Garden plans for spring"), [
      { text: "See [[Garden plans for spring]]." },
    ]);
    assert.deepStrictEqual(await linkedBy(workspace, accountId, "Garden plans for autumn"), [
      { text: "See " },
      mention(made.id, "Garden plans for autumn"),
      { text: "." },
    ]);
  });

  it("stays text when two live items show the title it names", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const first = untitledNote("Weekly sync", "Monday's.");
    const second = untitledNote("Weekly sync", "Thursday's.");
    await workspace.items.create(first);
    await workspace.items.create(second);

    for (const { id } of [first, second]) {
      assert.partialDeepStrictEqual(await workspace.items.read({ id }), {
        fields: { title: "Weekly sync" },
      });
    }

    assert.deepStrictEqual(await linkedBy(workspace, accountId, "Weekly sync"), [
      { text: "See [[Weekly sync]]." },
    ]);
  });
});
