import { createWorkspaceChanges } from "@repo/client/workspace-changes";
import { deferred } from "@repo/contract/deferred";
import { createFakeWorkspace } from "@repo/contract/test-support/fake-workspace.test-utils";
import type { FakeWorkspace } from "@repo/contract/test-support/fake-workspace.test-utils";
import { InfiniteQueryObserver, MutationObserver } from "@tanstack/react-query";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";

import { newId } from "./new-id.ts";
import { fakePageWorkspace } from "../test-support/fake-page-workspace.test-utils.ts";
import { organizedOverlay } from "./workspace-writes.ts";
import type { FolderOp } from "@repo/client/offline-writes";
import { createPageQueryClient } from "./v1.ts";

describe(organizedOverlay.name, () => {
  it("pins, moves and retitles the file and its card", () => {
    const fake = createFakeWorkspace();
    const id = fake.seed.file({ parentId: fake.seed.folder("Trips"), title: "Plans" });

    const laid = organizedOverlay({
      parent: null,
      ids: [id],
      pinned: true,
      title: "Trip",
    }).file(fake.held(id));

    assert.strictEqual(laid.fields.parentId, null);
    assert.notStrictEqual(laid.fields.pinnedAt, null);
    assert.strictEqual(laid.fields.title, "Trip");
    assert.strictEqual(laid.card.title, "Trip");
  });

  it("lays a file's fields as the fake workspace lands them", async () => {
    const fake = createFakeWorkspace();
    const parentId = fake.seed.folder("Trips");
    const id = fake.seed.file({ title: "Plans" });
    const input = { ids: [id], parent: { id: parentId }, pinned: true, title: "Trip" };
    const laid = organizedOverlay(input).file(fake.held(id));
    await fake.device("laptop").client.workspace.files.organize(input);
    const { pinnedAt, ...laidRest } = laid.fields;
    const { pinnedAt: _heldPin, ...heldRest } = fake.held(id).fields;
    assert.deepStrictEqual(laidRest, heldRest);
  });

  it("keeps what the write leaves alone, and an unpinned file's pin goes", () => {
    const fake = createFakeWorkspace();
    const id = fake.seed.file({ parentId: fake.seed.folder("Trips"), pinnedAt: 5, title: "Plans" });
    const row = fake.listed(id);
    const laid = organizedOverlay({ ids: [id], pinned: false }).row(row);
    assert.deepStrictEqual(laid?.fields, { ...row.fields, pinnedAt: null });
    assert.strictEqual(laid?.card, row.card);
  });
});

const WRITES = new Set([
  "workspace.files.organize",
  "workspace.files.delete",
  "workspace.files.create",
]);

const queuedWrites = async (fake: FakeWorkspace, plan: readonly ("refused" | "held")[]) => {
  const held = deferred();
  let asked = 0;

  const { workspace } = fakePageWorkspace({
    answer: async (call) => {
      if (!WRITES.has(call.path)) {
        return;
      }

      const turn = plan[asked];
      asked += 1;

      if (turn === "refused") {
        throw new Error("The workspace refused it.");
      }

      await held.promise;
    },
    fake,
  });

  const queryClient = createPageQueryClient();
  const { queries } = workspace;
  const listing = queries.listing({ scope: { kind: "all" } });
  await Promise.all([
    queryClient.infiniteQuery(listing),
    queryClient.query(queries.scopes()),
    ...[...fake.files().keys()].map(async (id) => {
      await queryClient.query(queries.file(id));
    }),
  ]);

  return {
    folders: () => queryClient.getQueryData(queries.scopes().queryKey)?.folders ?? [],
    file: (id: string) => queryClient.getQueryData(queries.file(id).queryKey),
    answer: held.resolve,
    listed: () =>
      queryClient.getQueryData(listing.queryKey)?.pages.flatMap((page) => page.files) ?? [],
    queryClient,
    writes: workspace.writes,
  };
};

const pinnedIn = (rows: readonly { id: string; fields: { pinnedAt: number | null } }[]) =>
  rows.flatMap((row) => (row.fields.pinnedAt === null ? [] : [row.id]));

describe("a refused write", () => {
  it("puts back its own files alone, leaving a write asked after it", async () => {
    const fake = createFakeWorkspace();
    const first = fake.seed.file({ title: "First" });
    const second = fake.seed.file({ title: "Second" });
    const screen = await queuedWrites(fake, ["refused", "held"]);

    const pin = async (id: string) =>
      await new MutationObserver(screen.queryClient, screen.writes.organize()).mutate({
        ids: [id],
        pinned: true,
      });

    const refused = pin(first);
    const writing = pin(second);
    await assert.rejects(refused, /The workspace refused it\./u);

    assert.deepStrictEqual(pinnedIn(screen.listed()), [second]);
    assert.strictEqual(screen.file(first)?.fields.pinnedAt, null);
    assert.notStrictEqual(screen.file(second)?.fields.pinnedAt, null);
    screen.answer();
    await writing;
    assert.notStrictEqual(fake.file(second)?.fields.pinnedAt, null);
  });

  it("keeps a later rename of the same file in the listing and open row", async () => {
    const fake = createFakeWorkspace();
    const id = fake.seed.file({ title: "Before" });
    const screen = await queuedWrites(fake, ["refused", "held"]);

    const rename = async (title: string) =>
      await new MutationObserver(screen.queryClient, screen.writes.organize()).mutate({
        ids: [id],
        title,
      });

    const refused = rename("Refused");
    const writing = rename("Latest");
    await assert.rejects(refused, /The workspace refused it\./u);
    assert.strictEqual(screen.file(id)?.card.title, "Latest");
    assert.strictEqual(screen.listed()[0]?.card.title, "Latest");
    screen.answer();
    await writing;
    assert.strictEqual(fake.file(id)?.fields.title, "Latest");
  });

  it("asked after one already refused, leaves that one's files as its refusal put them", async () => {
    const fake = createFakeWorkspace();
    const first = fake.seed.file({ title: "First" });
    const second = fake.seed.file({ title: "Second" });
    const screen = await queuedWrites(fake, ["refused", "refused"]);

    const pin = async (id: string) =>
      await new MutationObserver(screen.queryClient, screen.writes.organize()).mutate({
        ids: [id],
        pinned: true,
      });

    const refusedFirst = pin(first);
    const refusedSecond = pin(second);
    await assert.rejects(refusedFirst, /The workspace refused it\./u);
    await assert.rejects(refusedSecond, /The workspace refused it\./u);

    assert.deepStrictEqual(pinnedIn(screen.listed()), []);
    assert.strictEqual(screen.file(first)?.fields.pinnedAt, null);
    assert.strictEqual(screen.file(second)?.fields.pinnedAt, null);
  });

  it("lists a deleted file again where it stood, and a delete asked after it stays", async () => {
    const fake = createFakeWorkspace();

    for (const title of ["One", "Two", "Three", "Four"]) {
      fake.seed.file({ title });
    }

    const screen = await queuedWrites(fake, ["refused", "held"]);
    const listed = screen.listed().map((row) => row.id);
    const [, refusedId, , deletedId] = listed;

    if (refusedId === undefined || deletedId === undefined) {
      throw new Error("the workspace lists fewer than four files");
    }

    const remove = async (id: string) =>
      await new MutationObserver(screen.queryClient, screen.writes.remove()).mutate({ ids: [id] });

    const refused = remove(refusedId);
    const writing = remove(deletedId);
    await assert.rejects(refused, /The workspace refused it\./u);

    assert.deepStrictEqual(
      screen.listed().map((row) => row.id),
      listed.filter((id) => id !== deletedId),
    );
    screen.answer();
    await writing;
  });

  it("puts back its own folders alone, leaving a folder write asked after it", async () => {
    const fake = createFakeWorkspace();
    const trips = fake.seed.folder("Trips");
    const screen = await queuedWrites(fake, ["refused", "held"]);

    const refused = new MutationObserver(screen.queryClient, screen.writes.folders()).mutate({
      id: newId(),
      op: "create",
      opId: newId(),
      parentId: null,
      title: "Plans",
    });

    const writing = new MutationObserver(screen.queryClient, screen.writes.folders()).mutate({
      id: trips,
      op: "rename",
      title: "Travel",
    });

    await assert.rejects(refused, /The workspace refused it\./u);

    assert.deepStrictEqual(
      screen.folders().map((folder) => folder.title),
      ["Travel"],
    );
    screen.answer();
    await writing;
  });
});

describe("a write waiting behind another", () => {
  it("refreshes the file after a queued rename followed by a saved view change", async () => {
    const fake = createFakeWorkspace();
    const id = fake.seed.file({ title: "Before" });
    const view = deferred();

    const { workspace } = fakePageWorkspace({
      answer: async ({ path }) => {
        if (path === "workspace.views.remove") {
          await view.promise;

          return { seq: 2 };
        }
      },
      fake,
    });

    const client = createPageQueryClient();
    const row = workspace.queries.file(id);
    await client.query(row);
    const { writes } = workspace;

    const rename = new MutationObserver(client, writes.organize()).mutate({
      ids: [id],
      title: "After",
    });

    const remove = new MutationObserver(client, writes.removeView()).mutate({ id: newId() });
    await rename;
    assert.strictEqual(client.getQueryState(row.queryKey)?.isInvalidated, false);
    view.resolve();
    await remove;
    assert.strictEqual(client.getQueryState(row.queryKey)?.isInvalidated, true);
  });

  it("stays laid over a watched listing while the one ahead of it lands, until it lands too", async () => {
    const fake = createFakeWorkspace();
    const first = fake.seed.file({ title: "First" });
    const second = fake.seed.file({ title: "Second" });
    const turns = [deferred(), deferred()];
    let asked = 0;

    const { workspace } = fakePageWorkspace({
      answer: async (call) => {
        if (call.path !== "workspace.files.organize") {
          return;
        }

        const turn = turns[asked];
        asked += 1;
        await turn?.promise;
      },
      fake,
    });

    const queryClient = createPageQueryClient();
    const listing = workspace.queries.listing({ scope: { kind: "all" } });

    const unwatch = new InfiniteQueryObserver(queryClient, listing).subscribe(() => {});

    const pinned = () =>
      new Set(
        pinnedIn(
          queryClient.getQueryData(listing.queryKey)?.pages.flatMap((page) => page.files) ?? [],
        ),
      );

    await waitFor(() => {
      assert.notStrictEqual(queryClient.getQueryData(listing.queryKey), undefined);
    });
    const { writes } = workspace;

    const pin = async (id: string) =>
      await new MutationObserver(queryClient, writes.organize()).mutate({
        ids: [id],
        pinned: true,
      });

    const firstWrite = pin(first);
    const secondWrite = pin(second);
    turns[0]?.resolve();
    await firstWrite;
    await waitFor(() => {
      assert.strictEqual(asked, 2);
    });

    assert.strictEqual(queryClient.isFetching(), 0);
    assert.deepStrictEqual(pinned(), new Set([first, second]));
    turns[1]?.resolve();
    await secondWrite;
    await waitFor(() => {
      assert.strictEqual(queryClient.isFetching(), 0);
    });
    assert.deepStrictEqual(pinned(), new Set([first, second]));
    assert.notStrictEqual(fake.file(second)?.fields.pinnedAt, null);
    unwatch();
  });
});

describe("what moved, asked while a write waits", () => {
  it("leaves the write laid over a watched listing until it lands, then reads what moved", async () => {
    const fake = createFakeWorkspace();
    const mine = fake.seed.file({ title: "Mine" });
    const theirs = fake.seed.file({ title: "Theirs" });
    const turn = deferred();

    const { workspace } = fakePageWorkspace({
      answer: async (call) => {
        if (call.path === "workspace.files.organize") {
          await turn.promise;
        }
      },
      fake,
    });

    const queryClient = createPageQueryClient();

    const changes = createWorkspaceChanges({
      client: workspace.wire.client,
      queries: workspace.wire.orpc,
      queryClient,
    });

    await changes.poll();
    const listing = workspace.queries.listing({ scope: { kind: "all" } });

    const unwatch = new InfiniteQueryObserver(queryClient, listing).subscribe(() => {});

    const rows = () =>
      queryClient.getQueryData(listing.queryKey)?.pages.flatMap((page) => page.files) ?? [];

    await waitFor(() => {
      assert.strictEqual(rows().length, 2);
    });

    const writing = new MutationObserver(queryClient, workspace.writes.organize()).mutate({
      ids: [mine],
      pinned: true,
    });

    await waitFor(() => {
      assert.deepStrictEqual(pinnedIn(rows()), [mine]);
    });
    await fake.device("phone").client.workspace.files.organize({ ids: [theirs], title: "Renamed" });
    await changes.poll();

    assert.strictEqual(queryClient.isFetching(), 0);
    assert.deepStrictEqual(pinnedIn(rows()), [mine]);
    turn.resolve();
    await writing;
    await waitFor(() => {
      assert.strictEqual(rows().find((row) => row.id === theirs)?.card.title, "Renamed");
    });
    assert.deepStrictEqual(pinnedIn(rows()), [mine]);
    unwatch();
  });
});

describe("a folder's delete", () => {
  it("takes every folder under it off the tree, one moved under another listed before it too", async () => {
    const fake = createFakeWorkspace();
    const top = fake.seed.folder("Top");
    const middle = fake.seed.folder("Middle");
    const bottom = fake.seed.folder("Bottom");
    const screen = await queuedWrites(fake, ["held", "held", "held"]);

    const write = async (op: FolderOp) =>
      await new MutationObserver(screen.queryClient, screen.writes.folders()).mutate(op);

    const writing = [
      write({ id: middle, op: "move", parentId: top }),
      write({ id: bottom, op: "move", parentId: middle }),
      write({ id: top, op: "delete" }),
    ];

    await waitFor(() => {
      assert.ok(screen.folders().every((folder) => folder.id !== top));
    });
    assert.deepStrictEqual(
      screen.folders().map((folder) => folder.title),
      [],
    );
    screen.answer();
    await Promise.all(writing);
  });

  it("takes what the folder holds off the listing at once, and puts it back when refused", async () => {
    const fake = createFakeWorkspace();
    const folder = fake.seed.folder("Trips");
    const under = fake.seed.file({ kind: "folder", parentId: folder, title: "Rome" });
    const inside = fake.seed.file({ parentId: under, title: "Plan" });
    const loose = fake.seed.file({ title: "Loose" });

    const erase = async (screen: Awaited<ReturnType<typeof queuedWrites>>) =>
      await new MutationObserver(screen.queryClient, screen.writes.folders()).mutate({
        id: folder,
        op: "delete",
      });

    const refused = await queuedWrites(fake, ["refused"]);
    const listed = refused.listed().map((row) => row.id);
    await assert.rejects(erase(refused), /The workspace refused it\./u);
    assert.deepStrictEqual(
      refused.listed().map((row) => row.id),
      listed,
    );

    const held = await queuedWrites(fake, ["held"]);
    const writing = erase(held);
    await waitFor(() => {
      assert.deepStrictEqual(
        held.listed().map((row) => row.id),
        [loose],
      );
    });
    held.answer();
    await writing;
    assert.notStrictEqual(fake.file(inside)?.fields.deletedAt, null);
  });

  it("leaves a file already in Deleted as it was", async () => {
    const fake = createFakeWorkspace();
    const folder = fake.seed.folder("Trips");
    const inside = fake.seed.file({ parentId: folder, title: "Plan" });
    const before = fake.seed.file({ parentId: folder, title: "Old plan" });
    await fake.device("phone").client.workspace.files.delete({ ids: [before] });
    const screen = await queuedWrites(fake, ["held"]);
    const deletedAt = screen.file(before)?.fields.deletedAt;
    assert.notStrictEqual(deletedAt, undefined);
    assert.notStrictEqual(deletedAt, null);

    const writing = new MutationObserver(screen.queryClient, screen.writes.folders()).mutate({
      id: folder,
      op: "delete",
    });

    await waitFor(() => {
      assert.notStrictEqual(screen.file(inside)?.fields.deletedAt, null);
    });
    assert.strictEqual(screen.file(before)?.fields.deletedAt, deletedAt);
    screen.answer();
    await writing;
  });
});
