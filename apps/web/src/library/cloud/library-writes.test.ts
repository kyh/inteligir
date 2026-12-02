import { createLibraryChanges } from "@repo/client/library-changes";
import { deferred } from "@repo/contract/deferred";
import { createFakeCell } from "@repo/contract/test-support/fake-cell.test-utils";
import type { FakeCell } from "@repo/contract/test-support/fake-cell.test-utils";
import { InfiniteQueryObserver, MutationObserver } from "@tanstack/react-query";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";

import { newId } from "./new-id.ts";
import { fakePageLibrary } from "../test-support/fake-page-library.test-utils.ts";
import { libraryQueries } from "./library-queries.ts";
import { libraryWrites, organizedOverlay } from "./library-writes.ts";
import { createPageQueryClient } from "./v1.ts";

describe(organizedOverlay.name, () => {
  it("lays a tag change over a row as the cell makes it, case by case", () => {
    const cell = createFakeCell();
    const id = cell.seed.item({ tags: ["Spring", "trips"] });

    const laid = organizedOverlay({
      addTags: ["SPRING", "plans"],
      ids: [id],
      removeTags: ["TRIPS"],
    }).row(cell.listed(id));

    assert.deepStrictEqual(laid?.fields.tags, ["Spring", "plans"]);
    assert.deepStrictEqual(laid?.tags, ["Spring", "plans"]);
  });

  it("pins, moves and retitles the item and its card", () => {
    const cell = createFakeCell();
    const id = cell.seed.item({ parentId: cell.seed.folder("Trips"), title: "Plans" });

    const laid = organizedOverlay({
      parent: null,
      ids: [id],
      pinned: true,
      title: "Trip",
    }).item(cell.held(id));

    assert.strictEqual(laid.fields.parentId, null);
    assert.notStrictEqual(laid.fields.pinnedAt, null);
    assert.strictEqual(laid.fields.title, "Trip");
    assert.strictEqual(laid.card.title, "Trip");
  });

  it("lays an item's fields as the fake cell lands them, a tag taken out and put back respelled where it stood", async () => {
    const cell = createFakeCell();
    const parentId = cell.seed.folder("Trips");
    const id = cell.seed.item({ tags: ["Spring", "trips", "work"], title: "Plans" });

    const input = {
      addTags: ["Trips", "plans"],
      ids: [id],
      parent: { id: parentId },
      pinned: true,
      removeTags: ["trips"],
      title: "Trip",
    };

    const laid = organizedOverlay(input).item(cell.held(id));
    await cell.device("laptop").client.library.items.organize(input);

    assert.deepStrictEqual(laid.fields.tags, ["Spring", "Trips", "work", "plans"]);
    const { pinnedAt, ...laidRest } = laid.fields;
    const { pinnedAt: _heldPin, ...heldRest } = cell.held(id).fields;
    assert.deepStrictEqual(laidRest, heldRest);
    assert.notStrictEqual(pinnedAt, null);
  });

  it("keeps what the write leaves alone, and an unpinned item's pin goes", () => {
    const cell = createFakeCell();
    const id = cell.seed.item({ parentId: cell.seed.folder("Trips"), pinnedAt: 5, title: "Plans" });
    const row = cell.listed(id);
    const laid = organizedOverlay({ ids: [id], pinned: false }).row(row);
    assert.deepStrictEqual(laid?.fields, { ...row.fields, pinnedAt: null });
    assert.strictEqual(laid?.card, row.card);
  });
});

const WRITES = new Set(["library.items.organize", "library.items.delete", "library.items.create"]);

const queuedWrites = async (cell: FakeCell, plan: readonly ("refused" | "held")[]) => {
  const held = deferred();
  let asked = 0;

  const { library } = fakePageLibrary({
    answer: async (call) => {
      if (!WRITES.has(call.path)) {
        return;
      }

      const turn = plan[asked];
      asked += 1;

      if (turn === "refused") {
        throw new Error("The cell refused it.");
      }

      await held.promise;
    },
    cell,
  });

  const queryClient = createPageQueryClient();
  const queries = libraryQueries(library.wire);
  const listing = queries.listing({ scope: { kind: "all" } });
  await Promise.all([
    queryClient.infiniteQuery(listing),
    queryClient.query(queries.scopes()),
    ...[...cell.items().keys()].map(async (id) => {
      await queryClient.query(queries.item(id));
    }),
  ]);

  return {
    folders: () => queryClient.getQueryData(queries.scopes().queryKey)?.containers ?? [],
    item: (id: string) => queryClient.getQueryData(queries.item(id).queryKey),
    land: held.resolve,
    listed: () =>
      queryClient.getQueryData(listing.queryKey)?.pages.flatMap((page) => page.items) ?? [],
    queryClient,
    writes: libraryWrites(library),
  };
};

const pinnedIn = (rows: readonly { id: string; fields: { pinnedAt: number | null } }[]) =>
  rows.flatMap((row) => (row.fields.pinnedAt === null ? [] : [row.id]));

describe("a refused write", () => {
  it("puts back its own items alone, leaving a write asked after it", async () => {
    const cell = createFakeCell();
    const first = cell.seed.item({ title: "First" });
    const second = cell.seed.item({ title: "Second" });
    const screen = await queuedWrites(cell, ["refused", "held"]);

    const pin = async (id: string) =>
      await new MutationObserver(screen.queryClient, screen.writes.organize()).mutate({
        ids: [id],
        pinned: true,
      });

    const refused = pin(first);
    const landing = pin(second);
    await assert.rejects(refused, /The cell refused it\./u);

    assert.deepStrictEqual(pinnedIn(screen.listed()), [second]);
    assert.strictEqual(screen.item(first)?.fields.pinnedAt, null);
    assert.notStrictEqual(screen.item(second)?.fields.pinnedAt, null);
    screen.land();
    await landing;
    assert.notStrictEqual(cell.item(second)?.fields.pinnedAt, null);
  });

  it("asked after one already refused, leaves that one's items as its refusal put them", async () => {
    const cell = createFakeCell();
    const first = cell.seed.item({ title: "First" });
    const second = cell.seed.item({ title: "Second" });
    const screen = await queuedWrites(cell, ["refused", "refused"]);

    const pin = async (id: string) =>
      await new MutationObserver(screen.queryClient, screen.writes.organize()).mutate({
        ids: [id],
        pinned: true,
      });

    const refusedFirst = pin(first);
    const refusedSecond = pin(second);
    await assert.rejects(refusedFirst, /The cell refused it\./u);
    await assert.rejects(refusedSecond, /The cell refused it\./u);

    assert.deepStrictEqual(pinnedIn(screen.listed()), []);
    assert.strictEqual(screen.item(first)?.fields.pinnedAt, null);
    assert.strictEqual(screen.item(second)?.fields.pinnedAt, null);
  });

  it("lists a deleted item again where it stood, and a delete asked after it stays", async () => {
    const cell = createFakeCell();

    for (const title of ["One", "Two", "Three", "Four"]) {
      cell.seed.item({ title });
    }

    const screen = await queuedWrites(cell, ["refused", "held"]);
    const listed = screen.listed().map((row) => row.id);
    const [, refusedId, , deletedId] = listed;

    if (refusedId === undefined || deletedId === undefined) {
      throw new Error("the cell lists fewer than four items");
    }

    const remove = async (id: string) =>
      await new MutationObserver(screen.queryClient, screen.writes.remove()).mutate({ ids: [id] });

    const refused = remove(refusedId);
    const landing = remove(deletedId);
    await assert.rejects(refused, /The cell refused it\./u);

    assert.deepStrictEqual(
      screen.listed().map((row) => row.id),
      listed.filter((id) => id !== deletedId),
    );
    screen.land();
    await landing;
  });

  it("puts back its own folders alone, leaving a folder write asked after it", async () => {
    const cell = createFakeCell();
    const trips = cell.seed.folder("Trips");
    const screen = await queuedWrites(cell, ["refused", "held"]);

    const refused = new MutationObserver(screen.queryClient, screen.writes.containers()).mutate({
      id: newId(),
      kind: "folder",
      op: "create",
      parentId: null,
      title: "Plans",
    });

    const landing = new MutationObserver(screen.queryClient, screen.writes.containers()).mutate({
      id: trips,
      op: "rename",
      title: "Travel",
    });

    await assert.rejects(refused, /The cell refused it\./u);

    assert.deepStrictEqual(
      screen.folders().map((folder) => folder.title),
      ["Travel"],
    );
    screen.land();
    await landing;
  });
});

describe("a write waiting behind another", () => {
  it("stays laid over a watched listing while the one ahead of it lands, until it lands too", async () => {
    const cell = createFakeCell();
    const first = cell.seed.item({ title: "First" });
    const second = cell.seed.item({ title: "Second" });
    const turns = [deferred(), deferred()];
    let asked = 0;

    const { library } = fakePageLibrary({
      answer: async (call) => {
        if (call.path !== "library.items.organize") {
          return;
        }

        const turn = turns[asked];
        asked += 1;
        await turn?.promise;
      },
      cell,
    });

    const queryClient = createPageQueryClient();
    const listing = libraryQueries(library.wire).listing({ scope: { kind: "all" } });

    const unwatch = new InfiniteQueryObserver(queryClient, listing).subscribe(() => {});

    const pinned = () =>
      new Set(
        pinnedIn(
          queryClient.getQueryData(listing.queryKey)?.pages.flatMap((page) => page.items) ?? [],
        ),
      );

    await waitFor(() => {
      assert.notStrictEqual(queryClient.getQueryData(listing.queryKey), undefined);
    });
    const writes = libraryWrites(library);

    const pin = async (id: string) =>
      await new MutationObserver(queryClient, writes.organize()).mutate({
        ids: [id],
        pinned: true,
      });

    const landingFirst = pin(first);
    const landingSecond = pin(second);
    turns[0]?.resolve();
    await landingFirst;
    await waitFor(() => {
      assert.strictEqual(asked, 2);
    });

    assert.strictEqual(queryClient.isFetching(), 0);
    assert.deepStrictEqual(pinned(), new Set([first, second]));
    turns[1]?.resolve();
    await landingSecond;
    await waitFor(() => {
      assert.strictEqual(queryClient.isFetching(), 0);
    });
    assert.deepStrictEqual(pinned(), new Set([first, second]));
    assert.notStrictEqual(cell.item(second)?.fields.pinnedAt, null);
    unwatch();
  });
});

describe("what moved, asked while a write waits", () => {
  it("leaves the write laid over a watched listing until it lands, then reads what moved", async () => {
    const cell = createFakeCell();
    const mine = cell.seed.item({ title: "Mine" });
    const theirs = cell.seed.item({ title: "Theirs" });
    const turn = deferred();

    const { library } = fakePageLibrary({
      answer: async (call) => {
        if (call.path === "library.items.organize") {
          await turn.promise;
        }
      },
      cell,
    });

    const queryClient = createPageQueryClient();

    const changes = createLibraryChanges({
      client: library.wire.client,
      queries: library.wire.orpc,
      queryClient,
    });

    await changes.poll();
    const listing = libraryQueries(library.wire).listing({ scope: { kind: "all" } });

    const unwatch = new InfiniteQueryObserver(queryClient, listing).subscribe(() => {});

    const rows = () =>
      queryClient.getQueryData(listing.queryKey)?.pages.flatMap((page) => page.items) ?? [];

    await waitFor(() => {
      assert.strictEqual(rows().length, 2);
    });

    const landing = new MutationObserver(queryClient, libraryWrites(library).organize()).mutate({
      ids: [mine],
      pinned: true,
    });

    await waitFor(() => {
      assert.deepStrictEqual(pinnedIn(rows()), [mine]);
    });
    await cell.device("phone").client.library.items.organize({ ids: [theirs], title: "Renamed" });
    await changes.poll();

    assert.strictEqual(queryClient.isFetching(), 0);
    assert.deepStrictEqual(pinnedIn(rows()), [mine]);
    turn.resolve();
    await landing;
    await waitFor(() => {
      assert.strictEqual(rows().find((row) => row.id === theirs)?.card.title, "Renamed");
    });
    assert.deepStrictEqual(pinnedIn(rows()), [mine]);
    unwatch();
  });
});
