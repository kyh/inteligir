import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { listingPage } from "./library-query.ts";

const NONE = new Set<never>();

describe("the Library's question to the listing", () => {
  it("asks a scope's first page of every kind while nothing narrows it", () => {
    assert.deepStrictEqual(listingPage({ kinds: NONE, scope: { kind: "all" }, words: "" }), {
      cursor: undefined,
      kinds: undefined,
      limit: 100,
      scope: { kind: "all" },
      words: undefined,
    });
  });

  it("narrows to the kinds chosen, and searches the words in the scope it lists", () => {
    const filter = {
      kinds: new Set(["link" as const]),
      scope: { kind: "deleted" as const },
      words: "draft",
    };

    assert.deepStrictEqual(listingPage(filter, 200), {
      cursor: 200,
      kinds: ["link"],
      limit: 100,
      scope: { kind: "deleted" },
      words: "draft",
    });
  });
});
