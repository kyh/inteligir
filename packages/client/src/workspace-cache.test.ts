import { createORPCErrorFromJson } from "@orpc/client";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { MutationObserver, QueryClient, QueryObserver } from "@tanstack/query-core";
import type { QueryKey } from "@tanstack/query-core";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { deferred } from "@repo/contract/deferred";
import { createFakeWorkspace } from "@repo/contract/test-support/fake-workspace.test-utils";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";

import { invalidateMoved, WORKSPACE_WRITES, retryUnlessRefused } from "./workspace-cache.ts";

const THREAD = "0199a4c2-0000-7000-8000-0000000000e1";

const heldReads = () => {
  const fake = createFakeWorkspace();
  const note = fake.held(fake.seed.file({ title: "Note" }));
  const other = fake.held(fake.seed.file({ title: "Other" }));
  const queries = createTanstackQueryUtils(fake.device("tab").client);
  const { agent, aiReading, files, listing } = queries.workspace;
  const queryClient = new QueryClient();

  const keys = {
    aiReading: aiReading.status.queryKey(),
    note: files.row.queryKey({ input: { id: note.id } }),
    other: files.get.queryKey({ input: { id: other.id } }),
    page: listing.page.queryKey({ input: { limit: 20, scope: { kind: "all" } } }),
    scopes: listing.scopes.queryKey(),
    threads: agent.list.queryKey({ input: {} }),
    titles: listing.titles.queryKey(),
    undoable: agent.undoable.queryKey({ input: { threadId: THREAD } }),
  } satisfies Record<string, QueryKey>;

  queryClient.setQueryData(keys.note, note);
  queryClient.setQueryData(keys.other, other);

  const held: readonly QueryKey[] = [
    keys.aiReading,
    keys.page,
    keys.scopes,
    keys.threads,
    keys.titles,
    keys.undoable,
  ];

  for (const key of held) {
    queryClient.setQueryData(key, "held");
  }

  return {
    keys,
    moved: (moved: Parameters<typeof invalidateMoved>[2]) =>
      invalidateMoved(queries, queryClient, moved),
    note,
    other,
    queryClient,
    staleOf: () =>
      Object.entries(keys)
        .filter(([, key]) => queryClient.getQueryState(key)?.isInvalidated === true)
        .map(([name]) => name)
        .toSorted(),
  };
};

describe("what an answer of what moved reads again", () => {
  it("reads again a file it holds an older copy of, and what the workspace lists, and no more", () => {
    const { moved, note, other, staleOf } = heldReads();

    const files = moved({
      tree: false,
      files: [
        { id: note.id, seq: note.seq + 1 },
        { id: other.id, seq: other.seq },
      ],
      threads: [],
    });

    assert.deepStrictEqual(staleOf(), ["note", "page", "scopes", "titles"]);
    assert.deepStrictEqual(files, new Set([note.id, other.id]));
  });

  it("reads again the rail's scopes and the workspace's settings for a tree that moved, and a thread for its turn or its undo", () => {
    const { moved, staleOf } = heldReads();
    assert.deepStrictEqual(moved({ tree: true, files: [], threads: [THREAD] }), new Set());
    assert.deepStrictEqual(staleOf(), ["aiReading", "scopes", "threads", "undoable"]);
  });

  it("reads every file and every thread again when more moved than an answer names", () => {
    const { moved, staleOf } = heldReads();
    assert.strictEqual(moved({ tree: false, files: "all", threads: "all" }), null);
    assert.deepStrictEqual(staleOf(), [
      "note",
      "other",
      "page",
      "scopes",
      "threads",
      "titles",
      "undoable",
    ]);
  });
});

describe("what moved, while a list's first read is out", () => {
  it("reads the list once more when that read lands, however much moved meanwhile", async () => {
    const { keys, moved, note, queryClient } = heldReads();
    queryClient.removeQueries({ queryKey: keys.titles });
    const first = deferred<string>();
    const reads = [first.promise, Promise.resolve("current")];
    let asked = 0;

    const screen = new QueryObserver(queryClient, {
      queryFn: async () => {
        asked += 1;

        return await (reads.shift() ?? Promise.reject(new Error("one read too many")));
      },
      queryKey: keys.titles,
      retry: false,
    });

    const close = screen.subscribe(Function.prototype.bind(null));
    assert.strictEqual(asked, 1);

    for (const seq of [note.seq + 1, note.seq + 2]) {
      moved({ files: [{ id: note.id, seq }], threads: [], tree: false });
    }

    assert.strictEqual(asked, 1);
    first.resolve("before the move");
    await waitFor(() => {
      assert.strictEqual(screen.getCurrentResult().data, "current");
    });
    assert.strictEqual(queryClient.isFetching(), 0);
    assert.strictEqual(asked, 2);
    close();
  });
});

const queueWrite = (queryClient: QueryClient) => {
  const answer = deferred();

  const writing = new MutationObserver(queryClient, {
    mutationFn: async () => {
      await answer.promise;
    },
    scope: WORKSPACE_WRITES,
  }).mutate();

  return async () => {
    answer.resolve();
    await writing;
  };
};

describe("what moved, while a write waits in the workspace's queue", () => {
  it("keeps a row already refreshed by the time the queue drains", async () => {
    const { keys, moved, note, queryClient, staleOf } = heldReads();
    const finish = queueWrite(queryClient);
    const seq = note.seq + 1;

    moved({ files: [{ id: note.id, seq }], threads: [THREAD], tree: true });
    assert.deepStrictEqual(staleOf(), ["aiReading", "threads", "undoable"]);
    queryClient.setQueryData(keys.note, { ...note, seq });
    await finish();
    assert.deepStrictEqual(staleOf(), [
      "aiReading",
      "page",
      "scopes",
      "threads",
      "titles",
      "undoable",
    ]);
  });

  it("reads again what the write is laid over only once the queue is empty", async () => {
    const { moved, note, other, queryClient, staleOf } = heldReads();
    const finish = queueWrite(queryClient);

    moved({
      tree: true,
      files: [
        { id: note.id, seq: note.seq + 1 },
        { id: other.id, seq: other.seq + 1 },
      ],
      threads: [],
    });
    assert.deepStrictEqual(staleOf(), ["aiReading", "other"]);
    await finish();
    assert.deepStrictEqual(staleOf(), ["aiReading", "note", "other", "page", "scopes", "titles"]);
  });
});

const defined = (code: string) =>
  createORPCErrorFromJson({ code, data: undefined, defined: true, message: code });

describe("a read that did not land", () => {
  it("is asked again when it met no answer or a busy workspace, never for a refusal", () => {
    assert.strictEqual(retryUnlessRefused(0, new TypeError("Failed to fetch")), true);
    assert.strictEqual(retryUnlessRefused(0, defined("TOO_MANY_REQUESTS")), true);
    assert.strictEqual(retryUnlessRefused(3, new TypeError("Failed to fetch")), false);
    assert.strictEqual(retryUnlessRefused(0, defined("NOT_FOUND")), false);
    assert.strictEqual(retryUnlessRefused(0, defined("UNAUTHORIZED")), false);
  });
});
