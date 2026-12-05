import { listingView } from "@repo/client/listing-view";
import type { LibraryScope } from "@repo/contract/library-scope";
import { createFakeCell } from "@repo/contract/test-support/fake-cell.test-utils";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";
import { InfiniteQueryObserver, onlineManager } from "@tanstack/react-query";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { libraryQueries } from "../cloud/library-queries.ts";
import { createPageQueryClient } from "../cloud/v1.ts";
import { fakePageLibrary } from "../test-support/fake-page-library.test-utils.ts";
import { listingQuery, listingStanding, ownScopeOnly, saveTagsOf } from "./listing.ts";

describe("the grid's listing query", () => {
  it("narrows to the chip's kind only when one is pressed", () => {
    const all = { filter: {}, scope: { kind: "all" }, sort: "title", words: null } as const;
    assert.partialDeepStrictEqual(listingQuery({ ...all, kind: "pdf" }), {
      kinds: ["pdf"],
      sort: "title",
    });
    assert.ok(!("kinds" in listingQuery({ ...all, kind: null })));
  });

  it("asks the address's words, and none without them", () => {
    const all = { filter: {}, kind: null, scope: { kind: "all" }, sort: "title" } as const;
    assert.partialDeepStrictEqual(listingQuery({ ...all, words: "tidal" }), { words: "tidal" });
    assert.ok(!("words" in listingQuery({ ...all, words: null })));
  });

  it("asks the address's filter only when it narrows anything", () => {
    const all = { kind: null, scope: { kind: "all" }, sort: "title", words: null } as const;
    assert.partialDeepStrictEqual(listingQuery({ ...all, filter: { highlighted: true } }), {
      filter: { highlighted: true },
    });
    assert.ok(!("filter" in listingQuery({ ...all, filter: {} })));
  });
});

const lent = { error: null, fetchStatus: "fetching", isPlaceholderData: true } as const;
const OFFLINE = new TypeError("Failed to fetch");

describe("where the scope's listing stands", () => {
  it("is its own once its first page answers, an empty one too", () => {
    const read = { error: null, fetchStatus: "idle", isPlaceholderData: false } as const;
    assert.deepStrictEqual(listingStanding({ ...read, data: { total: 0 } }, true), {
      data: { total: 0 },
      from: "own",
      kind: "answered",
    });
  });

  it("lends what the tab left while its own is asked, and says whose scope that was", () => {
    assert.deepStrictEqual(listingStanding({ ...lent, data: { total: 4 } }, true), {
      data: { total: 4 },
      from: "same-scope",
      kind: "answered",
    });
    assert.deepStrictEqual(listingStanding({ ...lent, data: { total: 4 } }, false), {
      data: { total: 4 },
      from: "other-scope",
      kind: "answered",
    });
  });

  it("is asked, never empty, while the listing the tab left held nothing", () => {
    assert.deepStrictEqual(listingStanding({ ...lent, data: { total: 0 } }, true), {
      kind: "loading",
    });
    assert.deepStrictEqual(listingStanding({ ...lent, data: { total: 0 } }, false), {
      kind: "loading",
    });
  });

  it("stands as any read of the cell does with no listing to show", () => {
    const none = { data: undefined, isPlaceholderData: false } as const;
    assert.deepStrictEqual(
      listingStanding({ ...none, error: null, fetchStatus: "fetching" }, true),
      { kind: "loading" },
    );
    assert.deepStrictEqual(
      listingStanding({ ...none, error: OFFLINE, fetchStatus: "idle" }, true),
      { error: OFFLINE, kind: "unreachable" },
    );
  });

  it("needs a connection for a scope pressed offline, the scope left never drawn as its answer", async () => {
    const cell = createFakeCell();
    cell.seed.item({ title: "First" });
    const folder = cell.seed.folder("Trips");
    const queries = libraryQueries(fakePageLibrary({ cell }).library.wire);

    const asked = (scope: LibraryScope) =>
      queries.listing(listingQuery({ filter: {}, kind: null, scope, sort: "saved", words: null }));

    const observer = new InfiniteQueryObserver(createPageQueryClient(), asked({ kind: "all" }));
    const unwatch = observer.subscribe(() => {});

    const stands = (sameScope: boolean) => {
      const { data, error, fetchStatus, isPlaceholderData } = observer.getCurrentResult();

      return listingStanding(
        { data: listingView(data?.pages ?? []), error, fetchStatus, isPlaceholderData },
        sameScope,
      );
    };

    await waitFor(() => {
      assert.partialDeepStrictEqual(stands(true), { from: "own", kind: "answered" });
    });
    onlineManager.setOnline(false);
    observer.setOptions(asked({ kind: "parent", parentId: folder }));
    const offline = stands(false);
    onlineManager.setOnline(true);
    unwatch();
    assert.deepStrictEqual(offline, { kind: "needs-connection" });
  });
});

describe("a list's own rows", () => {
  it("are asked, never another scope's lent, and its own or its other order's as they stand", () => {
    const answered = { data: { total: 4 }, kind: "answered" } as const;
    assert.deepStrictEqual(ownScopeOnly({ ...answered, from: "other-scope" }), {
      kind: "loading",
    });
    assert.deepStrictEqual(ownScopeOnly({ ...answered, from: "same-scope" }), {
      ...answered,
      from: "same-scope",
    });
    assert.deepStrictEqual(ownScopeOnly({ ...answered, from: "own" }), {
      ...answered,
      from: "own",
    });
  });

  it("say why there are none while the read has not answered", () => {
    assert.deepStrictEqual(ownScopeOnly({ kind: "needs-connection" }), {
      kind: "needs-connection",
    });
    assert.deepStrictEqual(ownScopeOnly({ error: OFFLINE, kind: "unreachable" }), {
      error: OFFLINE,
      kind: "unreachable",
    });
  });
});

describe("a scope", () => {
  it("tags a save from it", () => {
    assert.deepStrictEqual(saveTagsOf({ kind: "tag", tag: "papers" }), ["papers"]);
  });
});
