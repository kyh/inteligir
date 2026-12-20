import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import { noteFixture, paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { signInPhone, signUpUser, userIdOf } from "../test-support/auth-requests.test-utils.ts";
import { personalWorkspace, seedFolder, seedFile } from "../test-support/workspace.fixture.ts";
import { extensionHeaders, phoneHeaders, v1Link } from "../test-support/v1-link.test-utils.ts";

const SAVED_AT = Date.UTC(2026, 9, 1);
const LINK = "https://example.com/durian";

const laptop = async () => {
  const { accountId, workspace } = await personalWorkspace();
  let saved = 0;

  const note = async (
    title: string,
    fields: Partial<WorkspaceFileFields> = {},
    blocks: readonly BodyBlock[] = [{ block: paragraph("p1", `${title}.`), section: "note" }],
  ) => {
    saved += 1;

    const { id } = await seedFile(accountId, {
      blocks,
      fields: noteFixture({ savedAt: SAVED_AT + saved * 1000, title, ...fields }),
    });

    return id;
  };

  return { accountId, workspace, note };
};

const reminding = (id: string, date: string, remind: string) =>
  [
    {
      block: {
        children: [
          { text: "Call " },
          { children: [{ text: "" }], date, remind, type: "date" as const },
          { text: "" },
        ],
        id,
        type: "p" as const,
      },
      section: "note" as const,
    },
  ] satisfies BodyBlock[];

const BY_TITLE = { scope: { kind: "all" }, sort: "title" } as const;

dbSuite("what the apps read of the workspace", () => {
  it("pages a listing from where the last page ended, counting each kind", async () => {
    const { workspace, note } = await laptop();

    for (const title of ["Cherry", "Apple", "Banana"]) {
      await note(title);
    }

    await note("", { kind: "url", url: LINK });

    const first = await workspace.listing.page({ ...BY_TITLE, kinds: ["md"], limit: 2 });
    assert.deepStrictEqual(
      first.files.map(({ card }) => card.title),
      ["Apple", "Banana"],
    );
    assert.partialDeepStrictEqual(first, { cursor: 2, kindCounts: { url: 1, md: 3 }, total: 3 });

    const last = await workspace.listing.page({
      ...BY_TITLE,
      cursor: first.cursor ?? 0,
      kinds: ["md"],
      limit: 2,
    });

    assert.deepStrictEqual(
      last.files.map(({ card }) => card.title),
      ["Cherry"],
    );
    assert.strictEqual(last.cursor, null);
    assert.partialDeepStrictEqual(
      await workspace.listing.page({ ...BY_TITLE, cursor: 9, kinds: ["md"], limit: 2 }),
      { cursor: null, files: [], total: 3 },
    );
  });

  it("orders each sort pinned first, then the newest saved, the latest changed or the title", async () => {
    const { accountId, workspace, note } = await laptop();
    const banana = await note("banana", { pinnedAt: SAVED_AT });
    const apple = await note("Apple");
    const cherry = await note("cherry");

    const { id: changed } = await seedFile(accountId, {
      fields: noteFixture({ savedAt: SAVED_AT, title: "Date" }),
      updatedAt: SAVED_AT + 60_000,
    });

    const ids = async (sort: "saved" | "modified" | "title") => {
      const page = await workspace.listing.page({ limit: 10, scope: { kind: "all" }, sort });

      return page.files.map(({ id }) => id);
    };

    assert.deepStrictEqual(await ids("saved"), [banana, cherry, apple, changed]);
    assert.deepStrictEqual(await ids("modified"), [banana, changed, cherry, apple]);
    assert.deepStrictEqual(await ids("title"), [banana, apple, cherry, changed]);
  });

  it("lists a folder with what is under it", async () => {
    const { accountId, workspace, note } = await laptop();
    const projects = await seedFolder(accountId, { name: "Projects" });
    const garden = await seedFolder(accountId, { name: "Garden", parentId: projects });
    const archive = await seedFolder(accountId, { deletedAt: SAVED_AT, name: "Archive" });
    await note("Filed", { parentId: garden });
    await note("Loose");
    await note("Archived", { parentId: archive });

    const titlesOf = async (scope: WorkspaceScope) => {
      const page = await workspace.listing.page({ limit: 10, scope, sort: "title" });

      return page.files.map(({ card }) => card.title);
    };

    assert.deepStrictEqual(await titlesOf({ parentId: projects, kind: "parent" }), ["Filed"]);
    assert.deepStrictEqual(await titlesOf({ parentId: archive, kind: "parent" }), []);
  });

  it("counts the rail: folders in rail order", async () => {
    const { accountId, workspace, note } = await laptop();
    const projects = await seedFolder(accountId, { name: "Projects" });
    const garden = await seedFolder(accountId, { name: "Garden", parentId: projects });
    const archive = await seedFolder(accountId, { name: "Archive" });
    await note("One", { parentId: garden });
    await note("Two");
    await note("Three", { deletedAt: SAVED_AT });
    await note("Four");
    await note("Five");

    assert.deepStrictEqual(await workspace.listing.scopes(), {
      deleted: 1,
      containers: [
        { id: archive, files: 0, kind: "folder", parentId: null, title: "Archive" },
        { id: projects, files: 1, kind: "folder", parentId: null, title: "Projects" },
        { id: garden, files: 1, kind: "folder", parentId: projects, title: "Garden" },
      ],
      total: 4,
      views: [],
    });
    const { containers, views } = await workspace.listing.scopes();
    assert.deepStrictEqual(await workspace.organize.outline(), { containers, views });
  });

  it("keeps folders out of live listings, counts and titles, and lists them in Deleted", async () => {
    const { accountId, workspace, note } = await laptop();
    const shelf = await seedFolder(accountId, { name: "Shelf" });
    const bin = await seedFolder(accountId, { deletedAt: SAVED_AT, name: "Bin" });
    const kept = await note("Kept", { parentId: shelf });

    const all = await workspace.listing.page({ limit: 10, scope: { kind: "all" } });
    assert.deepStrictEqual(
      all.files.map(({ id }) => id),
      [kept],
    );
    assert.partialDeepStrictEqual(all.kindCounts, { folder: 0, md: 1 });
    const binned = await workspace.listing.page({ limit: 10, scope: { kind: "deleted" } });
    assert.deepStrictEqual(
      binned.files.map(({ id }) => id),
      [bin],
    );
    assert.partialDeepStrictEqual(await workspace.listing.scopes(), {
      containers: [{ id: shelf, files: 1, kind: "folder", parentId: null, title: "Shelf" }],
      deleted: 1,
      total: 1,
    });
    assert.deepStrictEqual(await workspace.listing.titles(), {
      folders: [{ id: shelf, parentId: null, title: "Shelf" }],
      targets: [{ id: kept, parentId: shelf, title: "Kept" }],
    });
  });

  it("lists the reminders live notes hold, soonest first, and none from Deleted", async () => {
    const { workspace, note } = await laptop();

    const later = await note("Later", {}, reminding("a", "2026-12-21", "08:00"));
    const sooner = await note("Sooner", {}, reminding("b", "2026-12-20", "17:30"));
    await note("Gone", { deletedAt: SAVED_AT }, reminding("c", "2026-12-19", "09:00"));
    await note("Plain");

    assert.deepStrictEqual(await workspace.listing.reminders(), {
      reminders: [
        {
          at: "2026-12-20T17:30",
          blockId: "b",
          fileId: sooner,
          text: "Call 2026-12-20",
          title: "Sooner",
        },
        {
          at: "2026-12-21T08:00",
          blockId: "a",
          fileId: later,
          text: "Call 2026-12-21",
          title: "Later",
        },
      ],
    });
  });

  it("lists the notes right under a parent for the tree, and the root's", async () => {
    const { accountId, workspace, note } = await laptop();
    const projects = await seedFolder(accountId, { name: "Projects" });
    const plan = await note("Plan", { parentId: projects });
    await note("Clip", { kind: "url", parentId: projects, url: "https://example.com/clip" });
    const loose = await note("Loose");
    await note("Gone", { deletedAt: SAVED_AT, parentId: projects });

    assert.deepStrictEqual(await workspace.listing.children({ parentId: projects }), {
      children: [{ id: plan, kind: "md", title: "Plan" }],
      more: false,
    });
    assert.deepStrictEqual(await workspace.listing.children({ parentId: null }), {
      children: [{ id: loose, kind: "md", title: "Loose" }],
      more: false,
    });

    const inProjects = await workspace.listing.page({
      limit: 10,
      scope: { kind: "parent", parentId: projects },
      sort: "title",
    });

    assert.deepStrictEqual(
      inProjects.files.map(({ card }) => card.title),
      ["Clip", "Plan"],
    );
  });

  it("titles every file in the workspace, pinned first, and none in Deleted", async () => {
    const { workspace, note } = await laptop();
    const beta = await note("Beta");
    const alpha = await note("alpha");
    const pinned = await note("Zulu", { pinnedAt: SAVED_AT });
    await note("Gone", { deletedAt: SAVED_AT });
    assert.deepStrictEqual(await workspace.listing.titles(), {
      folders: [],
      targets: [
        { id: pinned, parentId: null, title: "Zulu" },
        { id: alpha, parentId: null, title: "alpha" },
        { id: beta, parentId: null, title: "Beta" },
      ],
    });
  });

  it("answers an agent's list a page at a time, filtered and in the order asked", async () => {
    const { accountId, workspace, note } = await laptop();
    const projects = await seedFolder(accountId, { name: "Projects" });
    const one = await note("Item 1.", { parentId: projects });

    const two = await note("Item 2.");

    const three = await note("Item 3.", { pinnedAt: SAVED_AT });

    const first = await workspace.files.list({ limit: 2 });
    assert.deepStrictEqual(
      first.files.map(({ id }) => id),
      [three, two],
    );
    assert.strictEqual(first.cursor, 2);
    const rest = await workspace.files.list({ cursor: first.cursor ?? 0, limit: 2 });
    assert.partialDeepStrictEqual(rest, { cursor: null, files: [{ id: one }] });

    const byTitle = await workspace.files.list({ kinds: ["md"], sort: "title" });
    assert.deepStrictEqual(
      byTitle.files.map(({ id }) => id),
      [three, one, two],
    );
    assert.deepStrictEqual(await workspace.files.list({ limit: 1, pinned: false }), {
      cursor: 1,
      files: [
        {
          parentId: null,
          id: two,
          kind: "md",
          pinned: false,
          savedAt: new Date(SAVED_AT + 2000).toISOString(),
          title: "Item 2.",
          url: null,
        },
      ],
    });
    assert.partialDeepStrictEqual(
      await workspace.files.list({ parentId: projects, responseFormat: "detailed" }),
      { files: [{ id: one, preview: "Item 1..", site: null }] },
    );
    assert.partialDeepStrictEqual(await workspace.files.list({ pinned: false }), {
      files: [{ id: two }, { id: one }],
    });
    assert.deepStrictEqual(await workspace.files.list({ kinds: ["url"] }), {
      cursor: null,
      files: [],
    });
  });

  it("lists, counts and titles no other account's files or folders", async () => {
    const { workspace, note } = await laptop();
    const mine = await note("Mine", {});
    const other = await laptop();
    const theirs = await seedFolder(other.accountId, { name: "Theirs" });
    await other.note("Theirs", { parentId: theirs });

    assert.partialDeepStrictEqual(
      await workspace.listing.page({ limit: 10, scope: { kind: "all" } }),
      { files: [{ id: mine }], total: 1 },
    );
    assert.partialDeepStrictEqual(
      await workspace.listing.page({ limit: 10, scope: { parentId: theirs, kind: "parent" } }),
      { files: [], total: 0 },
    );
    assert.partialDeepStrictEqual(await workspace.listing.scopes(), {
      containers: [],
      total: 1,
    });
    assert.deepStrictEqual(await workspace.listing.titles(), {
      folders: [],
      targets: [{ id: mine, parentId: null, title: "Mine" }],
    });
  });

  it("answers a signed-in device on /v1/rpc from its own account's workspace", async () => {
    const { cookie } = await signUpUser("workspace-reads@example.test");
    const accountId = await userIdOf(cookie);
    const { id } = await seedFile(accountId, { fields: noteFixture({ title: "On the wire" }) });

    for (const link of [
      v1Link(phoneHeaders(await signInPhone("workspace-reads@example.test"))),
      v1Link(extensionHeaders(cookie)),
    ]) {
      assert.partialDeepStrictEqual(await link.workspace.files.list({}), {
        files: [{ id, title: "On the wire" }],
      });
      assert.partialDeepStrictEqual(
        await link.workspace.listing.page({ limit: 10, scope: { kind: "all" } }),
        { files: [{ id }], total: 1 },
      );
    }
  });
});
