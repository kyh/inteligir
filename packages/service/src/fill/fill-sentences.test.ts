import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { failureOf, fileOnlyLinked } from "./fill-sentences.ts";

describe("the fill's sentences", () => {
  it("says each failure the way the item does", () => {
    assert.strictEqual(
      failureOf({ kind: "refused", refusal: "private-network" }).sentence,
      "This address is on a private network, which the cloud can't reach, so its page isn't read.",
    );
    assert.strictEqual(
      failureOf({ kind: "refused", refusal: "private-from-public" }).sentence,
      "The page pointed at an address on your own network, so it isn't read.",
    );
    assert.deepStrictEqual(failureOf({ kind: "refused", refusal: "address-literal" }), {
      sentence: "The cloud opens pages by name, so an address written as numbers isn't read.",
      transient: false,
    });
    assert.deepStrictEqual(
      failureOf({ kind: "status", reason: "not found", status: 404, transient: false }),
      {
        sentence: "The site answered 404 (not found).",
        transient: false,
      },
    );
    assert.deepStrictEqual(failureOf({ kind: "timeout" }), {
      sentence: "The page took too long to answer.",
      transient: true,
    });
    assert.strictEqual(
      fileOnlyLinked(24 * 1024 * 1024),
      "The file is 24 MB; only its link is kept (the limit is 10 MB).",
    );
    assert.strictEqual(
      fileOnlyLinked(10 * 1024 * 1024 + 1),
      "The file is over 10 MB; only its link is kept.",
    );
    assert.strictEqual(fileOnlyLinked(null), "The file is over 10 MB; only its link is kept.");
  });
});
