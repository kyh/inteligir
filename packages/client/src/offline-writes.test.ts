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

import { KEPT_WRITES, MAKE_NOTE, installOfflineWrites, isMakingNote } from "./offline-writes.ts";
import type { NoteToMake } from "./offline-writes.ts";

const NOTE = "0199a4c2-0000-7000-8000-0000000000e1";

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
