import { randomUUID } from "node:crypto";

import type { BodyBlock } from "@repo/contract/library/derive-item";
import type { LibraryItemFields } from "@repo/contract/library/library-item";
import { noteFixture, paragraph } from "@repo/contract/test-support/library-items.test-utils";
import { db } from "@repo/db/drizzle-client";
import { itemSearch } from "@repo/db/library-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, eq, sql } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";

import { landItem } from "../library/library-landing.ts";
import { readItem } from "../library/library-rows.ts";
import { writeLibrary } from "../library/library-store.ts";
import {
  createFolder,
  makeAccount,
  personalLibrary,
  seedItem,
} from "../test-support/library.fixture.ts";
import { planSearchQuery } from "./search-query.ts";
import { bodyTsqueryOf, isPrintableAscii, likeLiteral, tsqueryOf } from "./search-sql.ts";

const SAVED_AT = Date.UTC(2026, 9, 1);

const linesOf: (lines: readonly string[]) => BodyBlock[] = (lines: readonly string[]) =>
  lines.map((text, at) => ({ block: paragraph(`p${String(at)}`, text), section: "note" }));

const note = async (
  accountId: string,
  lines: readonly string[],
  fields: Partial<LibraryItemFields> = {},
) => {
  const { id } = await seedItem(accountId, {
    blocks: linesOf(lines),
    fields: noteFixture({ savedAt: SAVED_AT, title: "", ...fields }),
  });

  return id;
};

describe(tsqueryOf.name, () => {
  it("asks each term by its word or its stem's shadow, a prefix while it is typed", () => {
    const [all, any] = planSearchQuery("interviewing cand");
    assert.strictEqual(
      all === undefined ? null : tsqueryOf(all),
      "('interviewing' | '~interview') & ('cand':* | '~cand')",
    );
    assert.strictEqual(
      any === undefined ? null : tsqueryOf(any),
      "('interviewing' | '~interview') | ('cand':* | '~cand')",
    );
  });

  it("asks the body for any term at the body's weight", () => {
    const [all] = planSearchQuery("interviewing cand");
    assert.strictEqual(
      bodyTsqueryOf(all?.terms ?? []),
      "('interviewing':D | '~interview':D) | ('cand':*D | '~cand':D)",
    );
  });
});

describe("a literal needle", () => {
  it("is printable ascii on one line", () => {
    assert.strictEqual(isPrintableAscii("deploy now"), true);
    assert.strictEqual(isPrintableAscii("acción"), false);
    assert.strictEqual(isPrintableAscii("a\tb"), false);
    assert.strictEqual(isPrintableAscii("a\nb"), false);
  });

  it("is matched as written, a LIKE wildcard in it no wildcard", () => {
    assert.strictEqual(likeLiteral("50%_off\\"), "50\\%\\_off\\\\");
  });
});

dbSuite("a search in Postgres", () => {
  it("finds a word as it is typed, by its prefix, and a whole word by its stem", async () => {
    const { accountId, library } = await personalLibrary();
    const hiring = await note(accountId, ["Interviewing candidates this week."]);
    await note(accountId, ["Nothing to see."]);

    for (const typed of ["i", "int", "interv", "interviewing"]) {
      const found = await library.search({ query: typed });
      assert.deepStrictEqual(
        found.hits.map(({ id }) => id),
        [hiring],
      );
    }

    const byStem = await library.search({ query: "interviewer candidate" });
    assert.deepStrictEqual(
      byStem.hits.map(({ id }) => id),
      [hiring],
    );
    assert.strictEqual(byStem.hits[0]?.snippet, "Interviewing candidates this week.");
    assert.deepStrictEqual(await library.search({ query: "hire" }), {
      cursor: null,
      hits: [],
    });
  });

  it("searches by words and by a literal passage words alone cannot match", async () => {
    const { accountId, library } = await personalLibrary();
    const fox = await note(accountId, ["The quick brown fox."]);
    const code = await note(accountId, ["Call parse_v2(x) to read it."]);
    await note(accountId, ["Nothing to see."]);

    const words = await library.search({ query: "brown fox" });
    assert.deepStrictEqual(
      words.hits.map((hit) => hit.id),
      [fox],
    );
    const literal = await library.search({ query: "parse_v2(" });
    assert.deepStrictEqual(
      literal.hits.map((hit) => hit.id),
      [code],
    );
    assert.strictEqual(literal.hits[0]?.snippet, "Call parse_v2(x) to read it.");
    assert.deepStrictEqual(await library.search({ kinds: ["link"], query: "fox" }), {
      cursor: null,
      hits: [],
    });
  });

  it("matches a literal's wildcards as the characters they are", async () => {
    const { accountId, library } = await personalLibrary();
    const sale = await note(accountId, ["Take 50%_off today."]);
    await note(accountId, ["Take 50 or 5000 off."]);
    const found = await library.search({ query: "50%_o" });
    assert.deepStrictEqual(
      found.hits.map(({ id }) => id),
      [sale],
    );
  });

  it("leaves a needle too short for trigrams to the words", async () => {
    const { accountId, library } = await personalLibrary();
    const word = await note(accountId, ["v2 ships."]);
    await note(accountId, ["parse_v2 inside a word."]);
    const found = await library.search({ query: "v2" });
    assert.deepStrictEqual(
      found.hits.map(({ id }) => id),
      [word],
    );
  });

  it("asks for every word first, then for any when none holds them all", async () => {
    const { accountId, library } = await personalLibrary();
    const fox = await note(accountId, ["A brown fox."]);
    const elephant = await note(accountId, ["An elephant."], { savedAt: SAVED_AT + 1 });

    const either = await library.search({ query: "brown elephant" });
    assert.deepStrictEqual(either.hits.map(({ id }) => id).toSorted(), [elephant, fox].toSorted());

    const both = await note(accountId, ["A brown elephant."]);
    const all = await library.search({ query: "brown elephant" });
    assert.deepStrictEqual(
      all.hits.map(({ id }) => id),
      [both],
    );
  });

  it("ranks a title's hit above a body's", async () => {
    const { accountId, library } = await personalLibrary();
    const body = await note(accountId, ["The roadmap is due."], { savedAt: SAVED_AT + 1 });
    const title = await note(accountId, ["Plans."], { title: "Roadmap" });
    const found = await library.search({ query: "roadmap" });
    assert.deepStrictEqual(
      found.hits.map(({ id }) => id),
      [title, body],
    );
    assert.strictEqual(found.hits[0]?.snippet, "Roadmap");
  });

  it("finds an item in Deleted only from Deleted, by its words alone", async () => {
    const { accountId, library } = await personalLibrary();
    const gone = await note(accountId, ["A fox long gone."], { deletedAt: SAVED_AT + 5 });
    const kept = await note(accountId, ["The fox naps in the sun."]);
    await note(accountId, ["The dog barks."]);

    const live = await library.listing.page({ limit: 10, scope: { kind: "all" }, words: "fox" });
    assert.deepStrictEqual(
      live.items.map(({ id }) => id),
      [kept],
    );
    assert.strictEqual(live.items[0]?.snippet, "The fox naps in the sun.");

    const deleted = await library.listing.page({
      limit: 10,
      scope: { kind: "deleted" },
      words: "fox",
    });

    assert.deepStrictEqual(
      deleted.items.map(({ id }) => id),
      [gone],
    );
    assert.strictEqual(deleted.items[0]?.snippet, "A fox long gone.");
    assert.partialDeepStrictEqual(
      await library.listing.page({ limit: 10, scope: { kind: "all" }, words: "aps" }),
      { items: [{ id: kept, snippet: "The fox naps in the sun." }] },
    );
    assert.partialDeepStrictEqual(
      await library.listing.page({ limit: 10, scope: { kind: "deleted" }, words: "ong" }),
      { items: [], total: 0 },
    );
  });

  it("cuts a passage from what an item's fields say when its body holds no match", async () => {
    const { accountId, library } = await personalLibrary();
    const tagged = await note(accountId, ["Nothing here."], { tags: ["gardening"] });
    const found = await library.search({ query: "garden" });
    assert.strictEqual(found.hits.length, 1);
    assert.partialDeepStrictEqual(found.hits, [{ id: tagged, snippet: "gardening" }]);
  });

  it("reads the body of a hit only when its body's words hold a term", async () => {
    const { accountId, library } = await personalLibrary();

    const titled = await note(accountId, ["Nothing here."], {
      tags: ["gardening"],
      title: "Gardening",
    });

    const typed = await note(accountId, ["Weeding the gardens today."]);
    await db
      .update(itemSearch)
      .set({ text: "A gardening line the body's words never held." })
      .where(and(eq(itemSearch.accountId, accountId), eq(itemSearch.itemId, titled)));
    const found = await library.search({ query: "gard" });
    assert.deepStrictEqual(
      new Map(found.hits.map((hit) => [hit.id, hit.snippet])),
      new Map([
        [titled, "gardening"],
        [typed, "Weeding the gardens today."],
      ]),
    );
  });

  it("names at most its candidates for a literal passage more items hold", async () => {
    const { accountId, library } = await personalLibrary();

    for (let n = 0; n < 230; n += 1) {
      await note(accountId, [`Row ${String(n)}: abcxyzzydef.`], { title: `Row ${String(n)}` });
    }

    const named = new Set<string>();
    let cursor: number | undefined;

    do {
      const page = await library.search({ cursor, limit: 50, query: "xyzzy" });

      for (const hit of page.hits) {
        assert.ok(hit.snippet.includes("abcxyzzydef"));
        named.add(hit.id);
      }

      cursor = page.cursor ?? undefined;
    } while (cursor !== undefined);

    assert.strictEqual(named.size, 200);
  });

  it("keeps an item's search row through a pin, a move and Deleted and back, and writes it again for a new name, tag, alias or note", async () => {
    const { accountId, library } = await personalLibrary();
    const id = await note(accountId, ["Quarterly planning."], { title: "Roadmap" });

    const found = async (query: string) => {
      const { hits } = await library.search({ query });

      return hits.map((hit) => [hit.id, hit.snippet]);
    };

    const rowVersion = async () => {
      const [row] = await db
        .select({ version: sql<string>`xmin::text` })
        .from(itemSearch)
        .where(and(eq(itemSearch.accountId, accountId), eq(itemSearch.itemId, id)));

      return row?.version;
    };

    const written = await rowVersion();
    const parentId = await createFolder(library, "Shelf");
    await library.items.organize({ ids: [id], pinned: true });
    await library.items.organize({ ids: [id], parent: { id: parentId } });
    await library.items.delete({ ids: [id] });
    assert.deepStrictEqual(await found("planning"), []);
    await library.items.restore({ ids: [id] });
    assert.deepStrictEqual(await found("planning"), [[id, "Quarterly planning."]]);
    assert.strictEqual(await rowVersion(), written);

    await library.items.organize({ ids: [id], title: "Strategy" });
    assert.deepStrictEqual(await found("strategy"), [[id, "Strategy"]]);
    assert.deepStrictEqual(await found("roadmap"), []);
    await library.items.organize({ addTags: ["okr"], ids: [id] });
    assert.deepStrictEqual(await found("okr"), [[id, "okr"]]);
    await writeLibrary(
      { accountId, actor: { kind: "person" } },
      { answer: z.unknown(), opId: undefined },
      async (scope) => {
        const before = await readItem(scope.tx, accountId, id);

        if (before === null) {
          throw new Error("the item is gone");
        }

        const fields = { ...before.fields, aliases: ["Northstar"] };

        return await landItem(scope, { before, body: null, fields, itemId: id });
      },
    );
    assert.deepStrictEqual(await found("northstar"), [[id, "Strategy"]]);
    await library.items.edit({
      edits: [{ newText: "Annual budget.", oldText: "Quarterly planning." }],
      id,
    });
    assert.deepStrictEqual(await found("budget"), [[id, "Annual budget."]]);
    assert.deepStrictEqual(await found("planning"), []);
    assert.notStrictEqual(await rowVersion(), written);
  });

  it("answers no other account's items", async () => {
    const { accountId, library } = await personalLibrary();
    const mine = await note(accountId, ["A shared word: quokka."]);
    const other = await makeAccount();
    await note(other, ["A shared word: quokka."]);
    await seedItem(other, { fields: noteFixture({ title: "quokka" }), id: randomUUID() });
    const found = await library.search({ query: "quokka" });
    assert.deepStrictEqual(
      found.hits.map(({ id }) => id),
      [mine],
    );
    const literal = await library.search({ query: "word: quo" });
    assert.deepStrictEqual(
      literal.hits.map(({ id }) => id),
      [mine],
    );
  });
});
