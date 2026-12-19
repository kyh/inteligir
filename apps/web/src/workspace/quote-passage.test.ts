import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { quotePassage } from "./quote-passage.ts";

describe("a passage the person asked the agent about", () => {
  it("is quoted on lines of its own and once", () => {
    const quote = "> first\n> second\n\n";
    assert.strictEqual(quotePassage("", "first\nsecond"), quote);
    assert.strictEqual(
      quotePassage("Compare these.\n", "first\nsecond"),
      `Compare these.\n\n${quote}`,
    );
    assert.strictEqual(quotePassage(quote, "first\nsecond"), quote);
  });
});
