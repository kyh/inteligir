import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { formatCount, plural } from "./plural.ts";

describe("a count in product copy", () => {
  it("groups thousands, alone and before its noun", () => {
    assert.strictEqual(formatCount(8512), "8,512");
    assert.strictEqual(plural(8512, "item"), "8,512 items");
    assert.strictEqual(plural(1, "item"), "1 item");
    assert.strictEqual(plural(0, "workspace call"), "0 workspace calls");
  });
});
