import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { createFakeWorkspace } from "@repo/contract/test-support/fake-workspace.test-utils";
import {
  MutationObserver,
  QueryClient,
  dehydrate,
  hydrate,
  onlineManager,
} from "@tanstack/query-core";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import {
  KEPT_WRITES,
  MAKE_NOTE,
  installOfflineWrites,
  isMakingNote,
  makeNote,
  showProperties,
} from "./offline-writes.ts";
import type { NoteToMake } from "./offline-writes.ts";

const NOTE = "0199a4c2-0000-7000-8000-0000000000e1";
const OTHER = "0199a4c2-0000-7000-8000-0000000000e2";

afterEach(() => {
  onlineManager.setOnline(true);
});

describe("writes kept while offline", () => {
  it("makes a note asked for offline once a later launch is back online", async () => {
    const fake = createFakeWorkspace();
    const { client } = fake.device("tab");
    const orpc = createTanstackQueryUtils(client);

    onlineManager.setOnline(false);
    const before = new QueryClient();
    installOfflineWrites(before, client, orpc);

    const asked = new MutationObserver<unknown, Error, NoteToMake>(before, {
      mutationKey: [...MAKE_NOTE],
    }).mutate({
      blocks: [],
      id: NOTE,
      parentId: null,
      savedAt: 1,
      title: "On the train",
    });

    asked.catch(() => null);

    assert.strictEqual(isMakingNote(before, NOTE), true);

    const kept = structuredClone(dehydrate(before, KEPT_WRITES));
    assert.strictEqual(kept.mutations.length, 1);

    const after = new QueryClient();
    installOfflineWrites(after, client, orpc);
    hydrate(after, kept);
    onlineManager.setOnline(true);
    await after.resumePausedMutations();

    assert.strictEqual(fake.files().get(NOTE)?.fields.title, "On the train");
    assert.strictEqual(isMakingNote(after, NOTE), false);
  });
});

describe(showProperties.name, () => {
  it("shows a change in a view before the workspace has it, and the next one on top", async () => {
    const { client } = createFakeWorkspace().device("tab");
    const orpc = createTanstackQueryUtils(client);
    const queryClient = new QueryClient();
    const rows = orpc.workspace.views.rows.queryOptions({ input: { source: { kind: "all" } } });

    for (const id of [NOTE, OTHER]) {
      await makeNote(client, { blocks: [], id, parentId: null, savedAt: 1, title: "Trip" });
    }

    await queryClient.query(rows);

    const held = () =>
      new Map(
        queryClient
          .getQueryData(rows.queryKey)
          ?.files.map(({ id, fields }) => [id, fields.properties]),
      );

    const when = { end: "2026-12-24", start: "2026-12-22" };
    await showProperties(queryClient, orpc, {
      fileId: NOTE,
      ops: [{ key: "When", op: "property", value: when }],
    });
    await showProperties(queryClient, orpc, {
      fileId: NOTE,
      ops: [{ key: "Packed", op: "property", value: true }],
    });

    assert.deepStrictEqual(held().get(NOTE), { Packed: true, When: when });
    assert.deepStrictEqual(held().get(OTHER), {});
  });

  it("leaves a view's first read running", async () => {
    const { client } = createFakeWorkspace().device("tab");
    const orpc = createTanstackQueryUtils(client);
    const queryClient = new QueryClient();
    const rows = orpc.workspace.views.rows.queryOptions({ input: { source: { kind: "all" } } });
    const reading = queryClient.query(rows);

    await showProperties(queryClient, orpc, {
      fileId: NOTE,
      ops: [{ key: "Packed", op: "property", value: true }],
    });

    const read = await reading;
    assert.deepStrictEqual(read.files, []);
  });
});
