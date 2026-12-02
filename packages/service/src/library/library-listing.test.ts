import type { BodyBlock } from "@repo/contract/library/derive-item";
import type { LibraryItemFields } from "@repo/contract/library/library-item";
import type { LibraryScope } from "@repo/contract/library-scope";
import { noteFixture, paragraph } from "@repo/contract/test-support/library-items.test-utils";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { signInPhone, signUpUser, userIdOf } from "../test-support/auth-requests.test-utils.ts";
import { personalLibrary, seedFolder, seedItem } from "../test-support/library.fixture.ts";
import { extensionHeaders, phoneHeaders, v1Link } from "../test-support/v1-link.test-utils.ts";

const SAVED_AT = Date.UTC(2026, 9, 1);
const LINK = "https://example.com/durian";

const laptop = async () => {
  const { accountId, library } = await personalLibrary();
  let saved = 0;

  const note = async (
    title: string,
    fields: Partial<LibraryItemFields> = {},
    blocks: readonly BodyBlock[] = [{ block: paragraph("p1", `${title}.`), section: "note" }],
  ) => {
    saved += 1;

    const { id } = await seedItem(accountId, {
      blocks,
      fields: noteFixture({ savedAt: SAVED_AT + saved * 1000, title, ...fields }),
    });

    return id;
  };

  return { accountId, library, note };
};

const BY_TITLE = { scope: { kind: "all" }, sort: "title" } as const;

dbSuite("what the apps read of the library", () => {
  it("pages a listing from where the last page ended, counting each kind", async () => {
    const { library, note } = await laptop();

    for (const title of ["Cherry", "Apple", "Banana"]) {
      await note(title);
    }

    await note("", { kind: "link", url: LINK });

    const first = await library.listing.page({ ...BY_TITLE, kinds: ["note"], limit: 2 });
    assert.deepStrictEqual(
      first.items.map(({ card }) => card.title),
      ["Apple", "Banana"],
    );
    assert.partialDeepStrictEqual(first, { cursor: 2, kindCounts: { link: 1, note: 3 }, total: 3 });

    const last = await library.listing.page({
      ...BY_TITLE,
      cursor: first.cursor ?? 0,
      kinds: ["note"],
      limit: 2,
    });

    assert.deepStrictEqual(
      last.items.map(({ card }) => card.title),
      ["Cherry"],
    );
    assert.strictEqual(last.cursor, null);
    assert.partialDeepStrictEqual(
      await library.listing.page({ ...BY_TITLE, cursor: 9, kinds: ["note"], limit: 2 }),
      { cursor: null, items: [], total: 3 },
    );
  });

  it("orders each sort pinned first, then the newest saved, the latest changed or the title", async () => {
    const { accountId, library, note } = await laptop();
    const banana = await note("banana", { pinnedAt: SAVED_AT });
    const apple = await note("Apple");
    const cherry = await note("cherry");

    const { id: changed } = await seedItem(accountId, {
      fields: noteFixture({ savedAt: SAVED_AT, title: "Date" }),
      updatedAt: SAVED_AT + 60_000,
    });

    const ids = async (sort: "saved" | "modified" | "title") => {
      const page = await library.listing.page({ limit: 10, scope: { kind: "all" }, sort });

      return page.items.map(({ id }) => id);
    };

    assert.deepStrictEqual(await ids("saved"), [banana, cherry, apple, changed]);
    assert.deepStrictEqual(await ids("modified"), [banana, changed, cherry, apple]);
    assert.deepStrictEqual(await ids("title"), [banana, apple, cherry, changed]);
  });

  it("lists a tag with the tags under it, a folder with what is under it, and Unsorted", async () => {
    const { accountId, library, note } = await laptop();
    const projects = await seedFolder(accountId, { name: "Projects" });
    const garden = await seedFolder(accountId, { name: "Garden", parentId: projects });
    const archive = await seedFolder(accountId, { deletedAt: SAVED_AT, name: "Archive" });
    await note("Filed", { parentId: garden, tags: ["work/garden"] });
    await note("Loose", { tags: ["working"] });
    await note("Archived", { parentId: archive, tags: ["work_x/y"] });

    const titlesOf = async (scope: LibraryScope) => {
      const page = await library.listing.page({ limit: 10, scope, sort: "title" });

      return page.items.map(({ card }) => card.title);
    };

    assert.deepStrictEqual(await titlesOf({ kind: "tag", tag: "WORK" }), ["Filed"]);
    assert.deepStrictEqual(await titlesOf({ kind: "tag", tag: "work_" }), []);
    assert.deepStrictEqual(await titlesOf({ parentId: projects, kind: "parent" }), ["Filed"]);
    assert.deepStrictEqual(await titlesOf({ parentId: archive, kind: "parent" }), []);
    assert.deepStrictEqual(await titlesOf({ kind: "unsorted" }), ["Archived", "Loose"]);
  });

  it("counts the rail: folders in rail order, each tag once under the spelling saved order meets first", async () => {
    const { accountId, library, note } = await laptop();
    const projects = await seedFolder(accountId, { name: "Projects" });
    const garden = await seedFolder(accountId, { name: "Garden", parentId: projects });
    const archive = await seedFolder(accountId, { name: "Archive" });
    await note("One", { parentId: garden, tags: ["work"] });
    await note("Two", { tags: ["Work", "home"] });
    await note("Three", { deletedAt: SAVED_AT, tags: ["gone"] });
    await note("Four", { tags: ["HOME"] }, [
      { block: paragraph("p1", "Back #home soon."), section: "note" },
    ]);
    await note("Five");

    assert.deepStrictEqual(await library.listing.scopes(), {
      deleted: 1,
      containers: [
        { id: archive, items: 0, kind: "folder", parentId: null, title: "Archive" },
        { id: projects, items: 1, kind: "folder", parentId: null, title: "Projects" },
        { id: garden, items: 1, kind: "folder", parentId: projects, title: "Garden" },
      ],
      inbox: 0,
      rules: [],
      tags: [
        { items: 2, tag: "HOME" },
        { items: 2, tag: "Work" },
      ],
      total: 4,
      unsorted: 3,
      untagged: 1,
      views: [],
    });
    const { tags } = await library.listing.scopes();
    const { containers } = await library.listing.scopes();
    assert.deepStrictEqual(await library.organize.outline(), { containers, tags });
  });

  it("keeps folders and lists out of live listings, counts and titles, and lists them in Deleted", async () => {
    const { accountId, library, note } = await laptop();
    const shelf = await seedFolder(accountId, { kind: "list", name: "Shelf" });
    const bin = await seedFolder(accountId, { deletedAt: SAVED_AT, name: "Bin" });
    const kept = await note("Kept", { parentId: shelf });

    const all = await library.listing.page({ limit: 10, scope: { kind: "all" } });
    assert.deepStrictEqual(
      all.items.map(({ id }) => id),
      [kept],
    );
    assert.partialDeepStrictEqual(all.kindCounts, { folder: 0, list: 0, note: 1 });
    const binned = await library.listing.page({ limit: 10, scope: { kind: "deleted" } });
    assert.deepStrictEqual(
      binned.items.map(({ id }) => id),
      [bin],
    );
    assert.partialDeepStrictEqual(await library.listing.scopes(), {
      containers: [{ id: shelf, items: 1, kind: "list", parentId: null, title: "Shelf" }],
      deleted: 1,
      total: 1,
      unsorted: 0,
    });
    assert.deepStrictEqual(await library.listing.titles(), {
      targets: [{ id: kept, title: "Kept" }],
    });
  });

  it("lists the notes right under a parent for the tree, saying which hold more, and the root's", async () => {
    const { accountId, library, note } = await laptop();
    const projects = await seedFolder(accountId, { name: "Projects" });
    const plan = await note("Plan", { parentId: projects });
    const sub = await note("Sub", { parentId: plan });
    await note("Clip", { kind: "link", parentId: projects, url: "https://example.com/clip" });
    const loose = await note("Loose");
    await note("Gone", { deletedAt: SAVED_AT, parentId: projects });

    assert.deepStrictEqual(await library.listing.children({ parentId: projects }), {
      children: [{ hasChildren: true, id: plan, kind: "note", title: "Plan" }],
      more: false,
    });
    assert.deepStrictEqual(await library.listing.children({ parentId: plan }), {
      children: [{ hasChildren: false, id: sub, kind: "note", title: "Sub" }],
      more: false,
    });
    assert.deepStrictEqual(await library.listing.children({ parentId: null }), {
      children: [{ hasChildren: false, id: loose, kind: "note", title: "Loose" }],
      more: false,
    });

    const inProjects = await library.listing.page({
      limit: 10,
      scope: { kind: "parent", parentId: projects },
      sort: "title",
    });

    assert.deepStrictEqual(
      inProjects.items.map(({ card }) => card.title),
      ["Clip", "Plan", "Sub"],
    );
  });

  it("titles every item in the library, pinned first, and none in Deleted", async () => {
    const { library, note } = await laptop();
    const beta = await note("Beta");
    const alpha = await note("alpha");
    const pinned = await note("Zulu", { pinnedAt: SAVED_AT });
    await note("Gone", { deletedAt: SAVED_AT });
    assert.deepStrictEqual(await library.listing.titles(), {
      targets: [
        { id: pinned, title: "Zulu" },
        { id: alpha, title: "alpha" },
        { id: beta, title: "Beta" },
      ],
    });
  });

  it("answers an agent's list a page at a time, filtered and in the order asked", async () => {
    const { accountId, library, note } = await laptop();
    const projects = await seedFolder(accountId, { name: "Projects" });
    const one = await note("Item 1.", { parentId: projects, tags: ["n"] });

    const two = await note("Item 2.", { tags: ["N"] }, [
      { block: paragraph("p1", "Read #later."), section: "note" },
    ]);

    const three = await note("Item 3.", { pinnedAt: SAVED_AT, tags: ["n"] });

    const first = await library.items.list({ limit: 2 });
    assert.deepStrictEqual(
      first.items.map(({ id }) => id),
      [three, two],
    );
    assert.strictEqual(first.cursor, 2);
    const rest = await library.items.list({ cursor: first.cursor ?? 0, limit: 2 });
    assert.partialDeepStrictEqual(rest, { cursor: null, items: [{ id: one }] });

    const byTitle = await library.items.list({ kinds: ["note"], sort: "title", tag: "N" });
    assert.deepStrictEqual(
      byTitle.items.map(({ id }) => id),
      [three, one, two],
    );
    assert.deepStrictEqual(await library.items.list({ tag: "later" }), {
      cursor: null,
      items: [
        {
          parentId: null,
          id: two,
          kind: "note",
          pinned: false,
          savedAt: new Date(SAVED_AT + 2000).toISOString(),
          tags: ["N", "later"],
          title: "Item 2.",
          url: null,
        },
      ],
    });
    assert.partialDeepStrictEqual(
      await library.items.list({ parentId: projects, responseFormat: "detailed" }),
      { items: [{ id: one, preview: "Item 1..", site: null }] },
    );
    assert.partialDeepStrictEqual(await library.items.list({ pinned: false, tag: "n" }), {
      items: [{ id: two }, { id: one }],
    });
    assert.deepStrictEqual(await library.items.list({ kinds: ["link"] }), {
      cursor: null,
      items: [],
    });
  });

  it("lists, counts and titles no other account's items or folders", async () => {
    const { library, note } = await laptop();
    const mine = await note("Mine", { tags: ["shared"] });
    const other = await laptop();
    const theirs = await seedFolder(other.accountId, { name: "Theirs" });
    await other.note("Theirs", { parentId: theirs, tags: ["shared"] });

    assert.partialDeepStrictEqual(
      await library.listing.page({ limit: 10, scope: { kind: "all" } }),
      { items: [{ id: mine }], total: 1 },
    );
    assert.partialDeepStrictEqual(
      await library.listing.page({ limit: 10, scope: { parentId: theirs, kind: "parent" } }),
      { items: [], total: 0 },
    );
    assert.partialDeepStrictEqual(await library.listing.scopes(), {
      containers: [],
      tags: [{ items: 1, tag: "shared" }],
      total: 1,
    });
    assert.deepStrictEqual(await library.listing.titles(), {
      targets: [{ id: mine, title: "Mine" }],
    });
  });

  it("answers a signed-in device on /v1/rpc from its own account's library", async () => {
    const { cookie } = await signUpUser("library-reads@example.test");
    const accountId = await userIdOf(cookie);
    const { id } = await seedItem(accountId, { fields: noteFixture({ title: "On the wire" }) });

    for (const link of [
      v1Link(phoneHeaders(await signInPhone("library-reads@example.test"))),
      v1Link(extensionHeaders(cookie)),
    ]) {
      assert.partialDeepStrictEqual(await link.library.items.list({}), {
        items: [{ id, title: "On the wire" }],
      });
      assert.partialDeepStrictEqual(
        await link.library.listing.page({ limit: 10, scope: { kind: "all" } }),
        { items: [{ id }], total: 1 },
      );
    }
  });
});
