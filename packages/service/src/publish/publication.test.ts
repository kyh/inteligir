import { randomUUID } from "node:crypto";

import { paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { createFolder, personalWorkspace } from "../test-support/workspace.fixture.ts";
import { mintWorkspaceId } from "../workspace/workspace-ids.ts";
import { publishedPage } from "./publication.ts";

dbSuite("publishing to the web", () => {
  it("shows a published folder and the files under it, and nothing once taken down", async () => {
    const { workspace } = await personalWorkspace();
    const trips = await createFolder(workspace, "Trips");
    const elsewhere = await createFolder(workspace, "Elsewhere");
    const note = mintWorkspaceId(Date.now());
    const hidden = mintWorkspaceId(Date.now() + 1);

    await workspace.files.create({
      blocks: [{ block: paragraph(randomUUID(), "Pack light."), section: "note" }],
      id: note,
      parentId: trips,
      savedAt: Date.now(),
      title: "Lisbon",
    });
    await workspace.files.create({
      blocks: [],
      id: hidden,
      parentId: elsewhere,
      savedAt: Date.now(),
      title: "Private",
    });

    assert.deepStrictEqual(await workspace.files.publication({ id: trips }), { slug: null });

    const { slug } = await workspace.files.publish({ id: trips, opId: randomUUID() });
    assert.ok(slug !== null);
    assert.deepStrictEqual(await workspace.files.publish({ id: trips, opId: randomUUID() }), {
      slug,
    });

    const root = await publishedPage(db, slug, null);
    assert.strictEqual(root?.title, "Trips");
    assert.deepStrictEqual(
      root.children.map((child) => child.title),
      ["Lisbon"],
    );

    const child = await publishedPage(db, slug, note);
    assert.strictEqual(child?.markdown.includes("Pack light."), true);
    assert.deepStrictEqual(
      child.trail.map((step) => step.title),
      ["Trips"],
    );
    assert.strictEqual(await publishedPage(db, slug, hidden), null);

    await workspace.files.unpublish({ id: trips, opId: randomUUID() });
    assert.strictEqual(await publishedPage(db, slug, null), null);
  });
});
