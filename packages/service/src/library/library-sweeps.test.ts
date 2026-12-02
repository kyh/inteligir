import { randomUUID } from "node:crypto";

import { noteFields, stubFields } from "@repo/contract/library/item-makes";
import { paragraph } from "@repo/contract/test-support/library-items.test-utils";
import { db } from "@repo/db/drizzle-client";
import { item, itemTag, job, libraryState, purgedItem } from "@repo/db/library-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, count, eq, isNotNull, isNull } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";
import { z } from "zod";

import { drainJobs } from "../jobs/drain-jobs.ts";
import { personalLibrary } from "../test-support/library.fixture.ts";
import { mintLibraryId } from "./library-ids.ts";
import { landNewItems } from "./library-landing.ts";
import type { NewItem } from "./library-landing.ts";
import { writeLibrary } from "./library-store.ts";
import { sweepLotSchema } from "./library-sweeps.ts";
import { notSettling } from "../test-support/settling-jobs.test-utils.ts";

const PERSON = { kind: "person" } as const;
const SAVED_AT = 1_700_000_000_000;

const noteOf = (text: string, tags: readonly string[] = []) => {
  const id = mintLibraryId(Date.now());

  return {
    blocks: [{ block: paragraph(`${id}-p`, text), section: "note" }],
    fields: noteFields({ parentId: null, savedAt: SAVED_AT, tags: [...tags], title: "" }),
    id,
  } satisfies NewItem;
};

const seed = async (accountId: string, made: readonly NewItem[]) => {
  const landed = await writeLibrary(
    { accountId, actor: PERSON },
    { answer: z.number(), opId: undefined },
    async (scope) => {
      const outcomes = await landNewItems(scope, made);

      return outcomes.filter((outcome) => outcome.ok).length;
    },
  );

  assert.deepStrictEqual(landed, { ok: true, value: made.length });
};

const notesOf = (n: number) => Array.from({ length: n }, (_, at) => noteOf(`Loose ${String(at)}.`));

const counted = async (accountId: string, side: "live" | "deleted") => {
  const [row] = await db
    .select({ n: count() })
    .from(item)
    .where(
      and(
        eq(item.accountId, accountId),
        side === "live" ? isNull(item.deletedAt) : isNotNull(item.deletedAt),
      ),
    );

  return row?.n ?? 0;
};

const headOf = async (accountId: string) => {
  const [row] = await db
    .select({ head: libraryState.head })
    .from(libraryState)
    .where(eq(libraryState.accountId, accountId));

  return row?.head ?? 0;
};

const taggedWith = async (accountId: string, tag: string) => {
  const [row] = await db
    .select({ n: count() })
    .from(itemTag)
    .where(and(eq(itemTag.accountId, accountId), eq(itemTag.tag, tag)));

  return row?.n ?? 0;
};

dbSuite("a sweep over a scope", () => {
  it(
    "lands 5,000 items of each verb in one call, naming the ones a rule left as they were",
    { timeout: 60_000 },
    async () => {
      const { accountId, library } = await personalLibrary();
      const url = "https://pages.example/held";

      const link: NewItem = {
        blocks: [],
        fields: stubFields({ parentId: null, savedAt: SAVED_AT, tags: [], url }),
        id: mintLibraryId(Date.now()),
      };

      await seed(accountId, [link, ...notesOf(4999)]);
      const all = { except: [], scope: { kind: "all" as const } };
      const deleted = { except: [], scope: { kind: "deleted" as const } };

      const before = await headOf(accountId);
      assert.deepStrictEqual(await library.items.sweep({ ...all, verb: { kind: "delete" } }), {
        items: 5000,
        refused: [],
      });
      assert.strictEqual(await counted(accountId, "deleted"), 5000);
      assert.strictEqual(await headOf(accountId), before + 1);

      const { item: holder } = await library.items.saveLink({ url });
      assert.deepStrictEqual(await library.items.sweep({ ...deleted, verb: { kind: "restore" } }), {
        items: 5000,
        refused: [link.id],
      });
      assert.strictEqual(await counted(accountId, "live"), 5000);

      assert.deepStrictEqual(
        await library.items.sweep({
          ...all,
          verb: { kind: "organize", parent: { path: "Archive" }, pinned: true },
        }),
        { items: 5000, refused: [] },
      );
      const { fields: held } = await library.items.row({ id: holder.id });
      assert.notStrictEqual(held.parentId, null);
      assert.notStrictEqual(held.pinnedAt, null);

      await library.items.sweep({ ...all, verb: { kind: "delete" } });
      assert.deepStrictEqual(await library.items.sweep({ ...deleted, verb: { kind: "purge" } }), {
        items: 5001,
        refused: [],
      });
      assert.strictEqual(await counted(accountId, "deleted"), 0);

      const [purged] = await db
        .select({ n: count() })
        .from(purgedItem)
        .where(eq(purgedItem.accountId, accountId));

      assert.strictEqual(purged?.n, 5001);
    },
  );

  it("lands a change of tags over 1,000 items in the call, naming the one a rule left", async () => {
    const { accountId, library } = await personalLibrary();

    const full = noteOf(
      "Full of tags.",
      Array.from({ length: 500 }, (_, at) => `t${String(at)}`),
    );

    await seed(accountId, [full, ...notesOf(999)]);
    assert.deepStrictEqual(
      await library.items.sweep({
        except: [],
        scope: { kind: "all" },
        verb: { addTags: ["swept"], kind: "organize" },
      }),
      { items: 1000, refused: [full.id] },
    );
    assert.strictEqual(await taggedWith(accountId, "swept"), 999);
    const page = await library.listing.page({ limit: 1, scope: { kind: "tag", tag: "swept" } });
    assert.strictEqual(page.total, 999);
    const found = await library.search({ query: "swept" });
    assert.ok(found.hits.length > 0);
  });

  it(
    "leaves a change of tags over 1,000 items as lots, which the drain lands each as a write of its own",
    { timeout: 60_000 },
    async () => {
      const { accountId, library } = await personalLibrary();
      await seed(accountId, notesOf(1001));
      assert.deepStrictEqual(
        await library.items.sweep({
          except: [],
          scope: { kind: "all" },
          verb: { addTags: ["lot"], kind: "organize", pinned: true },
        }),
        { items: 1001, refused: [] },
      );

      const [pinned] = await db
        .select({ n: count() })
        .from(item)
        .where(and(eq(item.accountId, accountId), isNotNull(item.pinnedAt)));

      assert.strictEqual(pinned?.n, 1001);
      assert.strictEqual(await taggedWith(accountId, "lot"), 0);

      const lots = await db
        .select({ payload: job.payload })
        .from(job)
        .where(and(eq(job.accountId, accountId), eq(job.kind, "sweep")));

      const parsed = lots.map(({ payload }) => sweepLotSchema.parse(payload));
      assert.deepStrictEqual(
        parsed.map((lot) => lot.ids.length).toSorted((a, b) => a - b),
        [1, 1000],
      );
      const head = await headOf(accountId);

      assert.deepStrictEqual(await drainJobs({ accountId, budgetMs: 50_000 }), {
        dropped: 0,
        failed: 0,
        ran: 2,
      });
      assert.strictEqual(await taggedWith(accountId, "lot"), 1001);
      assert.deepStrictEqual(
        await db
          .select({ id: job.id })
          .from(job)
          .where(and(eq(job.accountId, accountId), notSettling)),
        [],
      );
      assert.strictEqual(await headOf(accountId), head + 2);
    },
  );

  it("organizes only the kinds it is narrowed to, and none of the items left out", async () => {
    const { accountId, library } = await personalLibrary();
    const kept = noteOf("Left out.");
    const swept = noteOf("Swept.");

    const link: NewItem = {
      blocks: [],
      fields: stubFields({
        parentId: null,
        savedAt: SAVED_AT,
        tags: [],
        url: `https://pages.example/${randomUUID()}`,
      }),
      id: mintLibraryId(Date.now()),
    };

    await seed(accountId, [kept, swept, link]);
    assert.deepStrictEqual(
      await library.items.sweep({
        except: [kept.id],
        kinds: ["note"],
        scope: { kind: "all" },
        verb: { addTags: ["swept"], kind: "organize" },
      }),
      { items: 1, refused: [] },
    );
    assert.partialDeepStrictEqual(await library.items.row({ id: swept.id }), {
      fields: { tags: ["swept"] },
    });
    assert.partialDeepStrictEqual(await library.items.row({ id: kept.id }), {
      fields: { tags: [] },
    });
    assert.partialDeepStrictEqual(await library.items.row({ id: link.id }), {
      fields: { tags: [] },
    });
  });

  it("files a scope under a note, leaving the note and the notes above it where they stand", async () => {
    const { accountId, library } = await personalLibrary();
    const top = noteOf("Top.");
    const under = { ...noteOf("Under."), fields: { ...noteOf("").fields, parentId: top.id } };
    const loose = noteOf("Loose.");
    await seed(accountId, [top, loose]);
    await seed(accountId, [under]);

    assert.deepStrictEqual(
      await library.items.sweep({
        except: [],
        scope: { kind: "all" },
        verb: { kind: "organize", parent: { id: under.id } },
      }),
      { items: 3, refused: [] },
    );
    assert.partialDeepStrictEqual(await library.items.row({ id: loose.id }), {
      fields: { parentId: under.id },
    });
    assert.partialDeepStrictEqual(await library.items.row({ id: top.id }), {
      fields: { parentId: null },
    });
    assert.partialDeepStrictEqual(await library.items.row({ id: under.id }), {
      fields: { parentId: top.id },
    });
  });
});
