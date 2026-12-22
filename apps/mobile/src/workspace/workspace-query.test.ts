import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { listingPage } from "./workspace-query.ts";

const NONE = new Set<never>();

describe("the Workspace's question to the listing", () => {
  it("asks a scope's first page of every kind while nothing narrows it", () => {
    assert.deepStrictEqual(listingPage({ kinds: NONE, scope: { kind: "all" }, words: "" }), {
      kinds: undefined,
      limit: 100,
      meaning: false,
      scope: { kind: "all" },
      words: undefined,
    });
  });

  it("narrows to the kinds chosen, and searches the scope it lists by words and meaning", () => {
    const filter = {
      kinds: new Set(["url" as const]),
      scope: { kind: "deleted" as const },
      words: "draft",
    };

    assert.deepStrictEqual(listingPage(filter), {
      kinds: ["url"],
      limit: 100,
      meaning: true,
      scope: { kind: "deleted" },
      words: "draft",
    });
  });
});
