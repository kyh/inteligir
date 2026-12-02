import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { z } from "zod";

import type { LibraryScope } from "../library-scope.ts";
import { blankItemFields } from "./item-makes.ts";
import {
  itemListing,
  itemSummary,
  LibraryIndex,
  listingPageOf,
  sweptIds,
} from "./library-index.ts";
import type { ItemListing, ListingQuery, ListingRow } from "./library-index.ts";
import type { LibraryItemFields } from "./library-item.ts";
import { listingPageInputSchema } from "./library-wire.ts";

const row = (id: string, overrides: Partial<ListingRow> = {}) =>
  ({
    deletedAt: null,
    parentId: null,
    id,
    inbox: { state: "done" },
    kind: "note",
    pinnedAt: null,
    savedAt: 0,
    tags: [],
    title: id,
    updatedAt: 0,
    url: null,
    ...overrides,
  }) satisfies ListingRow;

const query = (overrides: Partial<ListingQuery> = {}) =>
  ({
    deleted: false,
    limit: 50,
    offset: 0,
    order: { by: "saved" },
    ...overrides,
  }) satisfies ListingQuery;

const ids = (index: LibraryIndex<ListingRow>, overrides: Partial<ListingQuery> = {}) =>
  index.items(query(overrides)).items.map((item) => item.id);

const filled = () => {
  const index = new LibraryIndex<ListingRow>();
  index.upsert(row("work", { kind: "folder", title: "Work" }));
  index.upsert(row("plans", { kind: "folder", parentId: "work", title: "Plans" }));
  index.upsert(row("home", { kind: "folder", title: "Home" }));
  index.upsert(row("old", { savedAt: 1, title: "beta", updatedAt: 9 }));
  index.upsert(row("new", { parentId: "work", savedAt: 5, tags: ["Read/later"], title: "Alpha" }));
  index.upsert(
    row("link", {
      parentId: "plans",
      kind: "link",
      savedAt: 3,
      tags: ["read"],
      title: "gamma",
      url: "https://www.example.com/a",
    }),
  );
  index.upsert(row("pinned", { pinnedAt: 2, savedAt: 0, title: "zeta" }));
  index.upsert(row("binned", { deletedAt: 4, savedAt: 9 }));

  return index;
};

describe(LibraryIndex.name, () => {
  it("leads every order with pinned items and keeps Deleted apart", () => {
    const index = filled();
    assert.deepStrictEqual(ids(index), ["pinned", "new", "link", "old"]);
    assert.deepStrictEqual(ids(index, { order: { by: "modified" } }), [
      "pinned",
      "old",
      "link",
      "new",
    ]);
    assert.deepStrictEqual(ids(index, { order: { by: "title" } }), [
      "pinned",
      "new",
      "old",
      "link",
    ]);
    assert.deepStrictEqual(ids(index, { deleted: true }), ["binned"]);
  });

  it("filters by kind, tag family, folder tree, pin and saved dates, counting kinds apart", () => {
    const index = filled();
    const links = index.items(query({ kinds: ["link"] }));
    assert.deepStrictEqual(
      links.items.map((item) => item.id),
      ["link"],
    );
    assert.strictEqual(links.total, 1);
    assert.partialDeepStrictEqual(links.kindCounts, { link: 1, note: 3 });
    assert.deepStrictEqual(ids(index, { tag: "read" }), ["new", "link"]);
    assert.deepStrictEqual(ids(index, { parentId: "work" }), ["new", "link"]);
    assert.deepStrictEqual(ids(index, { parentId: "work", tag: "read/later" }), ["new"]);
    assert.deepStrictEqual(ids(index, { parentId: null }), ["pinned", "old"]);
    assert.deepStrictEqual(ids(index, { pinned: true }), ["pinned"]);
    assert.deepStrictEqual(ids(index, { pinned: false }), ["new", "link", "old"]);
    assert.deepStrictEqual(ids(index, { sinceMs: 3 }), ["new", "link"]);
    assert.deepStrictEqual(ids(index, { beforeMs: 3 }), ["pinned", "old"]);
    assert.deepStrictEqual(ids(index, { beforeMs: 5, sinceMs: 3 }), ["link"]);
  });

  it("orders a search's hits by rank, pinned first, and answers only those on its side", () => {
    const rank = new Map([
      ["old", 1],
      ["link", 0],
      ["binned", 2],
      ["pinned", 5],
    ]);

    const index = filled();
    assert.deepStrictEqual(ids(index, { order: { by: "rank", rank } }), ["pinned", "link", "old"]);
    assert.deepStrictEqual(ids(index, { deleted: true, order: { by: "rank", rank } }), ["binned"]);
  });

  it("pages a listing, naming where the next page starts until the list ends", () => {
    const page = filled().items(query({ limit: 2, offset: 1 }));
    assert.deepStrictEqual(
      page.items.map((item) => item.id),
      ["new", "link"],
    );
    assert.partialDeepStrictEqual(page, { next: 3, total: 4 });
    const last = filled().items(query({ limit: 2, offset: 3 }));
    assert.deepStrictEqual(
      last.items.map((item) => item.id),
      ["old"],
    );
    assert.partialDeepStrictEqual(last, { next: null, total: 4 });
    assert.strictEqual(filled().items(query({ limit: 4 })).next, null);
  });

  it("re-sorts only what a change moved", () => {
    const index = filled();
    assert.deepStrictEqual(ids(index), ["pinned", "new", "link", "old"]);
    index.upsert(row("old", { savedAt: 10, title: "beta", updatedAt: 9 }));
    assert.deepStrictEqual(ids(index), ["pinned", "old", "new", "link"]);
    index.upsert(row("new", { deletedAt: 11, parentId: "work", savedAt: 5, title: "Alpha" }));
    assert.deepStrictEqual(ids(index), ["pinned", "old", "link"]);
    index.remove("pinned");
    assert.deepStrictEqual(ids(index), ["old", "link"]);
  });

  it("counts the library's scopes, a folder holding what its children hold", () => {
    const index = filled();
    index.upsert(row("orphan", { parentId: "no-such-folder" }));
    assert.deepStrictEqual(index.scopes(), {
      deleted: 1,
      containers: [
        { id: "home", items: 0, kind: "folder", parentId: null, title: "Home" },
        { id: "work", items: 2, kind: "folder", parentId: null, title: "Work" },
        { id: "plans", items: 1, kind: "folder", parentId: "work", title: "Plans" },
      ],
      inbox: 0,
      tags: [
        { items: 1, tag: "read" },
        { items: 1, tag: "Read/later" },
      ],
      total: 5,
      unsorted: 3,
      untagged: 3,
    });
  });

  it("counts a tag under the spelling saved order meets first, the most held first", () => {
    const index = filled();
    index.upsert(row("echo", { savedAt: 4, tags: ["READ"] }));
    assert.deepStrictEqual(index.scopes().tags, [
      { items: 2, tag: "READ" },
      { items: 1, tag: "Read/later" },
    ]);
  });

  it("counts an item once under a tag it carries in two spellings", () => {
    const index = filled();
    index.upsert(row("twice", { savedAt: 6, tags: ["Read", "read"] }));
    assert.deepStrictEqual(index.scopes().tags, [
      { items: 2, tag: "Read" },
      { items: 1, tag: "Read/later" },
    ]);
  });

  it("orders tags held as often by code point, case aside, whatever the runtime's locale", () => {
    const index = filled();
    index.upsert(row("e", { tags: ["éclair"] }));
    index.upsert(row("f", { tags: ["fig"] }));
    assert.deepStrictEqual(
      index.scopes().tags.map(({ tag }) => tag),
      ["fig", "read", "Read/later", "éclair"],
    );
  });

  it("lists nothing under a folder no longer live, and what was in it as unsorted", () => {
    const index = filled();
    index.upsert(row("work", { deletedAt: 3, kind: "folder", title: "Work" }));
    assert.deepStrictEqual(ids(index, { parentId: "work" }), []);
    assert.deepStrictEqual(ids(index, { parentId: "plans" }), ["link"]);
    assert.deepStrictEqual(ids(index, { parentId: null }), ["pinned", "new", "old"]);
  });

  it("keeps folders and lists out of a live listing and its counts, and in Deleted", () => {
    const index = filled();
    index.upsert(row("shelf", { kind: "list", parentId: "work", title: "Shelf" }));
    index.upsert(row("bin", { deletedAt: 6, kind: "folder", title: "Bin" }));
    assert.deepStrictEqual(ids(index), ["pinned", "new", "link", "old"]);
    assert.deepStrictEqual(ids(index, { deleted: true }), ["binned", "bin"]);
    assert.partialDeepStrictEqual(index.scopes(), { deleted: 2, total: 4, unsorted: 2 });
  });

  it("lists a note's place in the tree: the notes right under a parent, saying which hold more", () => {
    const index = filled();
    index.upsert(row("sub", { parentId: "new", title: "Sub" }));
    index.upsert(row("clip", { kind: "link", parentId: "work", title: "Clip" }));
    assert.deepStrictEqual(index.children("work"), {
      children: [{ hasChildren: true, id: "new", kind: "note", title: "Alpha" }],
      more: false,
    });
    assert.deepStrictEqual(
      index.children("new").children.map(({ id }) => id),
      ["sub"],
    );
    assert.deepStrictEqual(
      index.children(null).children.map(({ id }) => id),
      ["old", "pinned"],
    );
    index.upsert(row("saved", { kind: "link", parentId: "old", title: "Saved" }));
    assert.partialDeepStrictEqual(
      index.children(null).children.find(({ id }) => id === "old"),
      {
        hasChildren: false,
      },
    );
  });

  it("files an item under a note and lists it in the note's folder too", () => {
    const index = filled();
    index.upsert(row("sub", { parentId: "new", savedAt: 7, title: "Sub" }));
    assert.deepStrictEqual(ids(index, { parentId: "work" }), ["sub", "new", "link"]);
    assert.deepStrictEqual(ids(index, { parentId: "new" }), ["sub"]);
  });

  it("titles every item outside Deleted, pinned first", () => {
    assert.deepStrictEqual(filled().titles(), {
      targets: [
        { id: "pinned", title: "zeta" },
        { id: "new", title: "Alpha" },
        { id: "old", title: "beta" },
        { id: "link", title: "gamma" },
      ],
    });
  });
});

const listing = (
  id: string,
  fields: Partial<LibraryItemFields>,
  tags: readonly string[] = fields.tags ?? [],
) =>
  itemListing(
    {
      card: { outline: [], preview: "", title: fields.title ?? id, words: 0 },
      fields: { ...blankItemFields(0), ...fields },
      id,
      seq: 1,
      updatedAt: 0,
    },
    tags,
  );

const answering = () => {
  const index = new LibraryIndex<ItemListing>();
  index.upsert(listing("cherry", { savedAt: 1, title: "Cherry" }));
  index.upsert(listing("apple", { savedAt: 2, title: "Apple" }, ["Fruit", "red"]));
  index.upsert(listing("banana", { savedAt: 3, title: "Banana" }));
  index.upsert(listing("durian", { kind: "link", savedAt: 4, url: "https://example.com/durian" }));

  return index;
};

const whole = (listed: ItemListing) => listed;

const noSearch = (): never => {
  throw new Error("a page with no words searched");
};

const pageOf = (
  index: LibraryIndex<ItemListing>,
  input: z.input<typeof listingPageInputSchema>,
  search: Parameters<typeof listingPageOf>[2] = noSearch,
) => listingPageOf(index, listingPageInputSchema.parse(input), search, whole, 0);

describe(listingPageOf.name, () => {
  it("pages a scope from where the last page ended, counting each kind", () => {
    const notes = {
      kinds: ["note" as const],
      scope: { kind: "all" as const },
      sort: "title" as const,
    };

    const first = pageOf(answering(), { ...notes, limit: 2 });
    assert.deepStrictEqual(
      first.items.map(({ card }) => card.title),
      ["Apple", "Banana"],
    );
    assert.partialDeepStrictEqual(first, { cursor: 2, kindCounts: { link: 1, note: 3 }, total: 3 });
    const { fields, ...firstRow } = first.items[0] ?? {};
    assert.deepStrictEqual(firstRow, {
      card: { outline: [], preview: "", title: "Apple", words: 0 },
      id: "apple",
      seq: 1,
      tags: ["Fruit", "red"],
      updatedAt: 0,
    });
    assert.partialDeepStrictEqual(fields, { title: "Apple" });

    const last = pageOf(answering(), { ...notes, cursor: 2, limit: 2 });
    assert.deepStrictEqual(
      last.items.map(({ card }) => card.title),
      ["Cherry"],
    );
    assert.strictEqual(last.cursor, null);
  });

  it("lists what a scope names: every item, Unsorted, a folder with what is under it, a tag, or Deleted", () => {
    const index = answering();
    const fruit = "01a0f4c2-c400-78d9-a955-7935ec13d6d5";
    const red = "01a0f4c2-c400-78d9-a955-7935ec13d6d6";
    index.upsert(listing(fruit, { kind: "folder", title: "Fruit" }));
    index.upsert(listing(red, { kind: "folder", parentId: fruit, title: "Red" }));
    index.upsert(listing("apple", { parentId: red, savedAt: 2, title: "Apple" }, ["Fruit"]));
    index.upsert(listing("elder", { deletedAt: 9, savedAt: 5, title: "Elder" }));

    const titles = (scope: LibraryScope) =>
      pageOf(index, { limit: 10, scope }).items.map(({ card }) => card.title);

    assert.deepStrictEqual(titles({ kind: "all" }), ["durian", "Banana", "Apple", "Cherry"]);
    assert.deepStrictEqual(titles({ kind: "unsorted" }), ["durian", "Banana", "Cherry"]);
    assert.deepStrictEqual(titles({ parentId: fruit, kind: "parent" }), ["Apple"]);
    assert.deepStrictEqual(titles({ kind: "tag", tag: "fruit" }), ["Apple"]);
    assert.deepStrictEqual(titles({ kind: "deleted" }), ["Elder"]);
  });

  it("answers only a search's hits on the scope's side, best first, cutting a passage for each row of the page alone", () => {
    const cut: string[] = [];
    const asked: [string, boolean][] = [];

    const search = (words: string, deleted: boolean) => {
      asked.push([words, deleted]);

      return {
        passage: (id: string) => {
          cut.push(id);

          return id === "cherry" ? "a cherry tree" : null;
        },
        rank: new Map([
          ["cherry", 0],
          ["banana", 1],
          ["apple", 2],
        ]),
      };
    };

    const page = pageOf(answering(), { limit: 2, scope: { kind: "all" }, words: "tree" }, search);
    assert.deepStrictEqual(
      page.items.map(({ id, snippet }) => [id, snippet]),
      [
        ["cherry", "a cherry tree"],
        ["banana", "Banana"],
      ],
    );
    assert.partialDeepStrictEqual(page, { cursor: 2, total: 3 });
    assert.deepStrictEqual(cut, ["cherry", "banana"]);

    const deleted = pageOf(
      answering(),
      { limit: 2, scope: { kind: "deleted" }, words: "tree" },
      search,
    );

    assert.deepStrictEqual(deleted.items, []);
    assert.deepStrictEqual(asked, [
      ["tree", false],
      ["tree", true],
    ]);
  });
});

describe(sweptIds.name, () => {
  it("names every item its scope lists, narrowed to its kinds, but those left out", () => {
    const index = filled();
    assert.deepStrictEqual(sweptIds(index, { except: ["old"], scope: { kind: "all" } }, 0), [
      "pinned",
      "new",
      "link",
    ]);
    assert.deepStrictEqual(
      sweptIds(
        index,
        { except: [], kinds: ["link"], scope: { parentId: "work", kind: "parent" } },
        0,
      ),
      ["link"],
    );
    assert.deepStrictEqual(sweptIds(index, { except: [], scope: { kind: "deleted" } }, 0), [
      "binned",
    ]);
  });
});

describe(itemSummary.name, () => {
  it("names an item by its row: every tag it carries, and its saved time as a date", () => {
    const saved = row("a", {
      parentId: "work",
      pinnedAt: 3,
      savedAt: Date.UTC(2026, 0, 2),
      tags: ["Read", "later"],
      url: "https://example.com/a",
    });

    assert.deepStrictEqual(itemSummary(saved), {
      parentId: "work",
      id: "a",
      kind: "note",
      pinned: true,
      savedAt: "2026-01-02T00:00:00.000Z",
      tags: ["Read", "later"],
      title: "a",
      url: "https://example.com/a",
    });
  });
});
