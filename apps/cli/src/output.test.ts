import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { printable } from "./output.ts";
import { UsageError } from "./tool-args.ts";

const ANSWER = {
  hits: [
    { id: "a", title: "Tulips" },
    { id: "b", title: "Roses" },
  ],
  cursor: null,
};

describe("--field", () => {
  it("walks a dotted path, by [n] or .n, counting a negative index from the end", () => {
    assert.strictEqual(printable(ANSWER, "hits[0].title"), "Tulips");
    assert.strictEqual(printable(ANSWER, "hits.1.id"), "b");
    assert.strictEqual(printable(ANSWER, "hits[-1].title"), "Roses");
    assert.strictEqual(printable(ANSWER, "cursor"), "null");
    assert.strictEqual(printable(ANSWER, "hits[0]"), JSON.stringify(ANSWER.hits[0], null, 2));
  });

  it("refuses a path that names nothing", () => {
    assert.throws(() => printable(ANSWER, "hits[5].title"), UsageError);
    assert.throws(() => printable(ANSWER, "nope"), UsageError);
  });

  it("prints the whole answer as JSON without one", () => {
    assert.strictEqual(printable(ANSWER, null), JSON.stringify(ANSWER, null, 2));
  });
});
