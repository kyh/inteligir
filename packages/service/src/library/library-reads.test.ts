import { randomUUID } from "node:crypto";

import type { BodyBlock } from "@repo/contract/library/derive-item";
import { stubFields } from "@repo/contract/library/item-makes";
import type { LibraryItemFields } from "@repo/contract/library/library-item";
import type { LibraryBlock } from "@repo/contract/library/library-nodes";
import { itemReadSchema } from "@repo/contract/library/library-wire";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import { noteFixture, paragraph } from "@repo/contract/test-support/library-items.test-utils";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { personalLibrary, seedItem } from "../test-support/library.fixture.ts";

const SAVED_AT = Date.UTC(2026, 9, 1);

const lines: (...texts: string[]) => BodyBlock[] = (...texts: string[]) =>
  texts.map((text, at) => ({ block: paragraph(`p${String(at)}`, text), section: "note" }));

const linkTo = (id: string, title: string, key: string) => {
  const block: LibraryBlock = {
    children: [
      { text: "See " },
      { children: [{ text: "" }], key: id, type: "mention", value: title },
      { text: "." },
    ],
    id: key,
    type: "p",
  };

  return { block, section: "note" } satisfies BodyBlock;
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

  throw new Error("the call answered what the test expected it to refuse");
};

dbSuite("what the library answers a read of one item", () => {
  it("reads an item back as markdown a page of blocks at a time, and none another account holds", async () => {
    const { accountId, library } = await personalLibrary();

    const { id } = await seedItem(accountId, {
      blocks: lines("First line.", "Second line.", "Third line."),
      fields: noteFixture({ savedAt: SAVED_AT, tags: ["Reading"], title: "Three lines" }),
    });

    const whole = await library.items.read({ id });
    assert.deepStrictEqual(whole.view, {
      from: 0,
      markdown: "First line.\n\nSecond line.\n\nThird line.\n",
      to: 3,
      total: 3,
    });
    assert.partialDeepStrictEqual(whole.fields, {
      deletedAt: null,
      kind: "note",
      savedAt: new Date(SAVED_AT).toISOString(),
      tags: ["Reading"],
      title: "Three lines",
    });
    assert.strictEqual(whole.fields.aliases, undefined);

    const page = await library.items.read({ count: 1, from: 1, id });
    assert.deepStrictEqual(page.view, { from: 1, markdown: "Second line.\n", to: 2, total: 3 });
    const detailed = await library.items.read({ id, responseFormat: "detailed" });
    assert.partialDeepStrictEqual(detailed.fields, { aliases: [], properties: {} });
    assert.strictEqual(await codeOf(library.items.read({ id: randomUUID() })), "NOT_FOUND");
    const { library: stranger } = await personalLibrary();
    assert.strictEqual(await codeOf(stranger.items.read({ id })), "NOT_FOUND");
  });

  it("ends a page before the block that would carry it past what one read carries, one block alone its own page", async () => {
    const { accountId, library } = await personalLibrary();
    const long = "word ".repeat(1200).trim();

    const { id } = await seedItem(accountId, {
      blocks: lines(long, long, long, long),
      fields: noteFixture({ title: "Long" }),
    });

    const first = await library.items.read({ id });
    assert.partialDeepStrictEqual(first.view, { from: 0, to: 2, total: 4 });
    assert.strictEqual(first.view.markdown, `${long}\n\n${long}\n`);
    assert.partialDeepStrictEqual(await library.items.read({ from: 2, id }), {
      view: { from: 2, to: 4 },
    });
    const longest = "word ".repeat(4000).trim();

    const alone = await seedItem(accountId, {
      blocks: lines(longest, "After it."),
      fields: noteFixture({ title: "Longest" }),
    });

    assert.partialDeepStrictEqual(await library.items.read({ id: alone.id }), {
      view: { from: 0, markdown: `${longest}\n`, to: 1, total: 2 },
    });
  });

  it("reads an item in Deleted with when it went there", async () => {
    const { accountId, library } = await personalLibrary();

    const { id } = await seedItem(accountId, {
      blocks: lines("Soon gone."),
      fields: noteFixture({ deletedAt: SAVED_AT + 1 }),
    });

    assert.partialDeepStrictEqual(await library.items.read({ id }), {
      fields: { deletedAt: new Date(SAVED_AT + 1).toISOString() },
    });
  });

  it("says where a link's reading stands, when it was read or tried as an instant", async () => {
    const { accountId, library } = await personalLibrary();
    const iso = new Date(SAVED_AT + 1).toISOString();

    const readings: [LibraryItemFields["reading"], unknown][] = [
      [{ state: "none" }, { state: "none" }],
      [
        { at: null, state: "pending" },
        { at: null, state: "pending" },
      ],
      [
        { at: SAVED_AT + 1, state: "pending" },
        { at: iso, state: "pending" },
      ],
      [
        { at: SAVED_AT + 1, state: "read" },
        { at: iso, state: "read" },
      ],
      [
        { at: null, error: "Timed out.", state: "failed" },
        { at: null, error: "Timed out.", state: "failed" },
      ],
    ];

    for (const [reading, read] of readings) {
      const fields = stubFields({
        parentId: null,
        savedAt: SAVED_AT,
        tags: [],
        url: `https://example.com/${randomUUID()}`,
      });

      const { id } = await seedItem(accountId, { fields: { ...fields, reading } });
      const answer = await library.items.read({ id });
      assert.deepStrictEqual(itemReadSchema.parse(answer).fields.reading, read);
    }
  });

  it("answers the item's own tags, the ones an organize takes out, where its summary names its text's too", async () => {
    const { accountId, library } = await personalLibrary();

    const { id } = await seedItem(accountId, {
      blocks: lines("Plant the #beans in spring."),
      fields: noteFixture({ savedAt: SAVED_AT, tags: ["garden"], title: "Beans" }),
    });

    assert.partialDeepStrictEqual(await library.items.read({ id }), {
      fields: { tags: ["garden"] },
      view: { markdown: "Plant the #beans in spring.\n" },
    });
    assert.partialDeepStrictEqual(await library.items.list({}), {
      items: [{ id, tags: ["beans", "garden"] }],
    });
    await library.items.organize({ ids: [id], removeTags: ["garden", "beans"] });
    assert.partialDeepStrictEqual(await library.items.read({ id }), { fields: { tags: [] } });
    assert.partialDeepStrictEqual(await library.items.list({}), {
      items: [{ id, tags: ["beans"] }],
    });
  });

  it("writes an item link under its item's title as it stands, and names the items linking in and out", async () => {
    const { accountId, library } = await personalLibrary();
    const renamed = await seedItem(accountId, { fields: noteFixture({ title: "New name" }) });

    const gone = await seedItem(accountId, {
      fields: noteFixture({ deletedAt: SAVED_AT, title: "Binned" }),
    });

    const page = await seedItem(accountId, {
      fields: noteFixture({ kind: "link", title: "", url: "https://example.com/a" }),
    });

    const id = randomUUID();
    const purged = randomUUID();
    await seedItem(accountId, {
      blocks: [
        linkTo(renamed.id, "Old name", "p1"),
        linkTo(gone.id, "Binned once", "p2"),
        linkTo(purged, "Purged", "p3"),
        linkTo(id, "Myself", "p4"),
      ],
      fields: noteFixture({ title: "Hub" }),
      id,
    });

    const into = await seedItem(accountId, {
      blocks: [linkTo(id, "Hub", "p1")],
      fields: noteFixture({ title: "Alpha" }),
    });

    const byAddress = await seedItem(accountId, {
      blocks: [
        {
          block: {
            children: [
              { children: [{ text: "the page" }], type: "a", url: "https://example.com/a" },
            ],
            id: "p1",
            type: "p",
          },
          section: "note",
        },
      ],
      fields: noteFixture({ title: "Beta" }),
    });

    const hub = await library.items.read({ id });
    assert.strictEqual(
      hub.view.markdown,
      `See [New name](mention:${renamed.id}).\n\nSee [Binned](mention:${gone.id}).\n\n` +
        `See [Purged](mention:${purged}).\n\nSee [Hub](mention:${id}).\n`,
    );
    assert.deepStrictEqual(hub.links, {
      in: [{ id: into.id, title: "Alpha" }],
      out: [{ id: renamed.id, title: "New name" }],
    });
    assert.partialDeepStrictEqual(await library.items.read({ id: page.id }), {
      links: { in: [{ id: byAddress.id, title: "Beta" }], out: [] },
    });
  });

  it("answers an agent's search with each hit's passage, its title when nothing else holds the words, cut short when concise", async () => {
    const { accountId, library } = await personalLibrary();
    const line = `A heron stood${" and then".repeat(40)}`;

    const { id } = await seedItem(accountId, {
      blocks: lines(line),
      fields: noteFixture({ savedAt: SAVED_AT, title: "Birds" }),
    });

    const title = `Herons ${"of the marsh ".repeat(20).trim()}`;

    const titled = await seedItem(accountId, {
      blocks: lines("Nothing here."),
      fields: noteFixture({ savedAt: SAVED_AT - 3 * 24 * 60 * 60 * 1000, title }),
    });

    const recent = await library.search({ query: "heron", savedAfter: "2026-10-01" });
    assert.deepStrictEqual(recent.hits, [
      {
        id,
        kind: "note",
        savedAt: new Date(SAVED_AT).toISOString(),
        snippet: `${line.slice(0, 87)}…`,
        title: "Birds",
        url: null,
      },
    ]);
    const older = await library.search({ query: "heron", savedBefore: "2026-09-30" });
    assert.strictEqual(older.hits.length, 1);
    assert.partialDeepStrictEqual(older.hits, [{ id: titled.id, snippet: title.slice(0, 160) }]);

    const detailed = await library.search({
      query: "heron",
      responseFormat: "detailed",
      savedBefore: "2026-09-30",
    });

    assert.strictEqual(detailed.hits.length, 1);
    assert.partialDeepStrictEqual(detailed.hits, [{ id: titled.id, snippet: title }]);
  });
});
