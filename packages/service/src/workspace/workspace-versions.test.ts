import { randomUUID } from "node:crypto";

import { paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { db } from "@repo/db/drizzle-client";
import { fileVersion } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { eq, sql } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";

import { personalWorkspace } from "../test-support/workspace.fixture.ts";
import { VERSION_GAP_MS } from "./file-versions.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";

type Workspace = Awaited<ReturnType<typeof personalWorkspace>>["workspace"];

const textOf = async (workspace: Workspace, id: string) => {
  const { blocks } = await workspace.files.get({ id });

  return JSON.stringify(blocks);
};

const versionsOf = async (workspace: Workspace, id: string) => {
  const { versions } = await workspace.files.versions({ id });

  return versions;
};

const ageVersions = async (fileId: string) => {
  await db
    .update(fileVersion)
    .set({ savedAt: sql`${fileVersion.savedAt} - ${VERSION_GAP_MS + 1}` })
    .where(eq(fileVersion.fileId, fileId));
};

dbSuite("a note's versions", () => {
  it("keeps the text a write replaces, once every ten minutes, and puts one back", async () => {
    const { workspace } = await personalWorkspace();
    const id = mintWorkspaceId(Date.now());

    await workspace.files.create({
      blocks: [{ block: paragraph(randomUUID(), "First draft."), section: "note" }],
      id,
      parentId: null,
      savedAt: Date.now(),
      title: "Essay",
    });

    await workspace.files.edit({
      edits: [{ newText: "Second draft.", oldText: "First draft." }],
      id,
    });
    await workspace.files.edit({
      edits: [{ newText: "Third draft.", oldText: "Second draft." }],
      id,
    });
    const [first, ...none] = await versionsOf(workspace, id);
    assert.deepStrictEqual(none, []);
    assert.strictEqual(first?.words, 2);

    await ageVersions(id);
    await workspace.files.edit({
      edits: [{ newText: "Fourth draft.", oldText: "Third draft." }],
      id,
    });
    const aged = await versionsOf(workspace, id);
    assert.strictEqual(aged.length, 2);
    const oldest = aged.at(-1)?.savedAt ?? 0;
    const { blocks } = await workspace.files.version({ id, savedAt: oldest });
    assert.ok(JSON.stringify(blocks).includes("First draft."));

    await workspace.files.restoreVersion({ id, savedAt: oldest });
    const restored = await textOf(workspace, id);
    assert.ok(restored.includes("First draft."));
    const after = await versionsOf(workspace, id);
    assert.strictEqual(after.length, 3);
    const { blocks: kept } = await workspace.files.version({ id, savedAt: after[0]?.savedAt ?? 0 });
    assert.ok(JSON.stringify(kept).includes("Fourth draft."));
  });
});
