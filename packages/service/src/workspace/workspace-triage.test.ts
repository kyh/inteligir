import { randomUUID } from "node:crypto";
import { NEW_LIST } from "@repo/contract/workspace/list-settings";

import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { createFolder, personalWorkspace } from "../test-support/workspace.fixture.ts";

const titlesOf = (page: { readonly files: readonly { readonly card: { title: string } }[] }) =>
  page.files.map(({ card }) => card.title);

dbSuite("bulk file selection", () => {
  it("organizes once in request order and refuses a foreign file before creating its destination", async () => {
    const { workspace } = await personalWorkspace();
    const other = await personalWorkspace();
    const foreign = await createFolder(other.workspace, "Private");
    const first = await createFolder(workspace, "First");
    const second = await createFolder(workspace, "Second");

    await assert.rejects(
      workspace.files.organize({ ids: [first, foreign], parent: { path: "New" } }),
      { code: "NOT_FOUND" },
    );
    const refused = await workspace.listing.scopes();
    assert.strictEqual(refused.containers.length, 2);
    const move = { ids: [second, first, second], opId: randomUUID(), parent: { path: "New" } };
    const answer = await workspace.files.organize(move);
    assert.deepStrictEqual(
      answer.files.map(({ id }) => id),
      [second, first],
    );
    assert.deepStrictEqual(await workspace.files.organize(move), answer);
    const moved = await workspace.listing.scopes();
    assert.strictEqual(moved.containers.length, 3);
  });

  it("deletes overlapping trees once and reports only missing selections on restore", async () => {
    const { workspace } = await personalWorkspace();
    const other = await personalWorkspace();
    const foreign = await createFolder(other.workspace, "Private");
    const root = await createFolder(workspace, "Root");
    const child = await createFolder(workspace, "Child", { parentId: root });
    const list = await createFolder(workspace, "List", { list: NEW_LIST, parentId: child });
    const missing = randomUUID();
    const ids = [child, foreign, root, child, missing, foreign];
    assert.deepStrictEqual(await workspace.files.delete({ ids }), {
      deleted: [child, root, list],
      missing: [foreign, missing],
    });
    assert.deepStrictEqual(await workspace.files.restore({ ids: [...ids, list] }), {
      addressHeld: [],
      missing: [foreign, missing],
      restored: [root, child, list].toSorted(),
    });
    const untouched = await other.workspace.files.row({ id: foreign });
    assert.strictEqual(untouched.fields.deletedAt, null);
  });
});

dbSuite("listing filters", () => {
  it("filters a listing by site and how recently it was saved", async () => {
    const { workspace } = await personalWorkspace();
    await workspace.files.saveLink({ title: "Repo", url: "https://github.com/a" });
    await workspace.files.saveLink({
      savedAt: Date.now() - 40 * 86_400_000,
      title: "Old repo",
      url: "https://gist.github.com/b",
    });

    const all = { limit: 50, scope: { kind: "all" } } as const;
    assert.deepStrictEqual(
      titlesOf(await workspace.listing.page({ ...all, filter: { site: "github.com" } })),
      ["Repo", "Old repo"],
    );
    assert.deepStrictEqual(
      titlesOf(
        await workspace.listing.page({
          ...all,
          filter: { savedWithin: "month", site: "github.com" },
        }),
      ),
      ["Repo"],
    );
  });
});
