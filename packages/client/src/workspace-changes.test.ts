import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { environmentManager, focusManager, onlineManager, QueryClient } from "@tanstack/query-core";
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { advanceTimers } from "@repo/contract/test-support/timers.test-utils";

import { createFakeWorkspace } from "@repo/contract/test-support/fake-workspace.test-utils";

import { createWorkspaceChanges } from "./workspace-changes.ts";
import type { FilesMoved } from "./workspace-cache.ts";

const BEAT_MS = 60_000;

const NOTICE_MS = 1000;

beforeEach(() => {
  mock.timers.enable();
  environmentManager.setIsServer(() => false);
});

afterEach(() => {
  focusManager.setFocused(undefined);
  onlineManager.setOnline(true);
  environmentManager.setIsServer(() => true);
  mock.timers.reset();
});

const askingTab = () => {
  const fake = createFakeWorkspace({ notices: true });
  const noteId = fake.seed.file({ title: "Note" });
  const { client } = fake.device("tab");
  const queries = createTanstackQueryUtils(client);
  const queryClient = new QueryClient();
  queryClient.mount();
  const changes = createWorkspaceChanges({ client, follow: fake.follow, queries, queryClient });
  const moved: FilesMoved[] = [];
  changes.onFiles((files) => {
    moved.push(files);
  });
  const row = queries.workspace.files.row.queryKey({ input: { id: noteId } });
  const listing = queries.workspace.listing.titles.queryKey();
  queryClient.setQueryData(row, fake.held(noteId));
  queryClient.setQueryData(listing, { folders: [], targets: [] });

  const stale = (key: typeof row | typeof listing) =>
    queryClient.getQueryState(key)?.isInvalidated === true;

  return {
    asks: () => fake.calls.filter((call) => call === "tab workspace/changes").length,
    changes,
    mac: fake.device("mac").client,
    moved,
    noteId,
    queryClient,
    stale: { listing: () => stale(listing), row: () => stale(row) },
    stop: () => {
      queryClient.unmount();
    },
  };
};

describe("what moved in the workspace, as a device asks it", () => {
  it("learns the head alone on its first ask", async () => {
    const tab = askingTab();
    await tab.mac.workspace.files.organize({ ids: [tab.noteId], title: "Renamed" });
    const stop = tab.changes.start();
    await advanceTimers(0);

    assert.strictEqual(tab.asks(), 1);
    assert.strictEqual(tab.stale.row(), false);
    assert.strictEqual(tab.stale.listing(), false);
    assert.deepStrictEqual(tab.moved, []);
    stop();
    tab.stop();
  });

  it("marks stale the reads over what another device's write moved, and says which files", async () => {
    const tab = askingTab();
    const stop = tab.changes.start();
    await advanceTimers(0);

    await tab.mac.workspace.files.organize({ ids: [tab.noteId], title: "Renamed" });
    await advanceTimers(NOTICE_MS);

    assert.strictEqual(tab.asks(), 2);
    assert.strictEqual(tab.stale.row(), true);
    assert.strictEqual(tab.stale.listing(), true);
    assert.deepStrictEqual(tab.moved, [new Set([tab.noteId])]);
    stop();
    tab.stop();
  });

  it("asks again at once when the device comes back into focus or back online", async () => {
    const tab = askingTab();
    const stop = tab.changes.start();
    await advanceTimers(0);

    focusManager.setFocused(false);
    focusManager.setFocused(true);
    await advanceTimers(0);
    assert.strictEqual(tab.asks(), 2);

    onlineManager.setOnline(false);
    onlineManager.setOnline(true);
    await advanceTimers(0);
    assert.strictEqual(tab.asks(), 3);
    stop();
    tab.stop();
  });

  it("asks nothing while the device is in the background, and nothing once stopped", async () => {
    const tab = askingTab();
    const stop = tab.changes.start();
    await advanceTimers(0);

    focusManager.setFocused(false);
    await advanceTimers(4 * BEAT_MS);
    assert.strictEqual(tab.asks(), 1);

    focusManager.setFocused(undefined);
    stop();
    await advanceTimers(4 * BEAT_MS);
    assert.strictEqual(tab.asks(), 1);
    tab.stop();
  });

  it("applies an answer before a poll settles", async () => {
    const tab = askingTab();
    await tab.changes.poll();

    await tab.mac.workspace.files.organize({ ids: [tab.noteId], title: "Renamed" });
    await tab.changes.poll();

    assert.strictEqual(tab.asks(), 2);
    assert.strictEqual(tab.stale.row(), true);
    tab.stop();
  });
});
