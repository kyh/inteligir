import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { createFolder, personalWorkspace } from "../test-support/workspace.fixture.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";

type Workspace = Awaited<ReturnType<typeof personalWorkspace>>["workspace"];

const makeNote = async (workspace: Workspace, parentId: string | null) => {
  const id = mintWorkspaceId(Date.now());

  await workspace.files.create({
    blocks: [],
    id,
    kind: "md",
    parentId,
    savedAt: Date.now(),
    title: "Task",
  });

  return id;
};

dbSuite("automations", () => {
  it("sets a property and moves a file when its status turns done, only in its folder", async () => {
    const { workspace } = await personalWorkspace();
    const tasks = await createFolder(workspace, "Tasks");
    const archive = await createFolder(workspace, "Archive");

    await workspace.automations.save({
      automation: {
        folderId: tasks,
        moveTo: archive,
        name: "File done tasks",
        paused: false,
        set: [{ property: "Reviewed", value: true }],
        when: { is: "Done", property: "Status" },
      },
    });

    const inTasks = await makeNote(workspace, tasks);
    const elsewhere = await makeNote(workspace, null);

    const doing = await workspace.write({
      fileId: inTasks,
      ops: [{ key: "Status", op: "property", value: "Doing" }],
    });

    assert.strictEqual(doing.file.fields.parentId, tasks);

    const done = await workspace.write({
      fileId: inTasks,
      ops: [{ base: "Doing", key: "Status", op: "property", value: "Done" }],
    });

    assert.strictEqual(done.file.fields.parentId, archive);
    assert.strictEqual(done.file.fields.properties.Reviewed, true);

    const other = await workspace.write({
      fileId: elsewhere,
      ops: [{ key: "Status", op: "property", value: "Done" }],
    });

    assert.strictEqual(other.file.fields.parentId, null);
    assert.strictEqual(other.file.fields.properties.Reviewed, undefined);
  });

  it("leaves files alone when a property it watches, or that property's option, is renamed", async () => {
    const { workspace } = await personalWorkspace();
    const archive = await createFolder(workspace, "Archive");
    const id = await makeNote(workspace, null);
    await workspace.properties.save({
      name: "Status",
      property: { name: "Status", options: [{ color: "blue", name: "Done" }], type: "select" },
    });
    await workspace.write({ fileId: id, ops: [{ key: "Status", op: "property", value: "Done" }] });
    await workspace.automations.save({
      automation: {
        folderId: null,
        moveTo: archive,
        name: "File done tasks",
        paused: false,
        set: [],
        when: { is: "Done", property: "Status" },
      },
    });

    await workspace.properties.save({
      name: "Status",
      property: { name: "Stage", options: [{ color: "blue", name: "Shipped" }], type: "select" },
      renamedOptions: [{ from: "Done", to: "Shipped" }],
    });

    assert.partialDeepStrictEqual(await workspace.files.get({ id }), {
      fields: { parentId: null, properties: { Stage: "Shipped" } },
    });
  });

  it("stops setting a deleted property, so the property stays gone", async () => {
    const { workspace } = await personalWorkspace();
    const id = await makeNote(workspace, null);

    const automation = { folderId: null, moveTo: null, name: "Finish", paused: false } as const;
    await workspace.write({ fileId: id, ops: [{ key: "Owner", op: "property", value: "Ana" }] });
    await workspace.automations.save({
      automation: {
        ...automation,
        set: [
          { property: "Owner", value: "Ben" },
          { property: "Reviewed", value: true },
        ],
        when: { property: "Status" },
      },
    });
    await workspace.automations.save({
      automation: {
        ...automation,
        set: [{ property: "Reviewed", value: true }],
        when: { property: "Owner" },
      },
    });

    await workspace.properties.remove({ name: "Owner" });

    const { automations } = await workspace.automations.list();
    assert.deepStrictEqual(
      automations.map(({ set, when }) => ({ set, when })),
      [{ set: [{ property: "Reviewed", value: true }], when: { property: "Status" } }],
    );

    const done = await workspace.write({
      fileId: id,
      ops: [{ key: "Status", op: "property", value: "Done" }],
    });

    assert.deepStrictEqual(done.file.fields.properties, { Reviewed: true, Status: "Done" });
    const { properties } = await workspace.properties.list();
    assert.ok(!properties.some(({ name }) => name === "Owner"));
  });

  it("lists, pauses and deletes automations, and refuses a folder that isn't there", async () => {
    const { workspace } = await personalWorkspace();

    const saved = await workspace.automations.save({
      automation: {
        folderId: null,
        moveTo: null,
        name: "Stamp",
        paused: true,
        set: [{ property: "Stamped", value: true }],
        when: { property: "Status" },
      },
    });

    const note = await makeNote(workspace, null);

    const paused = await workspace.write({
      fileId: note,
      ops: [{ key: "Status", op: "property", value: "Doing" }],
    });

    assert.strictEqual(paused.file.fields.properties.Stamped, undefined);

    const { automations } = await workspace.automations.list();
    assert.deepStrictEqual(
      automations.map(({ id, name }) => ({ id, name })),
      [{ id: saved.id, name: "Stamp" }],
    );

    await workspace.automations.remove({ id: saved.id });
    const after = await workspace.automations.list();
    assert.strictEqual(after.automations.length, 0);

    await assert.rejects(
      workspace.automations.save({
        automation: {
          folderId: mintWorkspaceId(Date.now()),
          moveTo: null,
          name: "Lost",
          paused: false,
          set: [{ property: "X", value: 1 }],
          when: { property: "Status" },
        },
      }),
    );
  });
});
