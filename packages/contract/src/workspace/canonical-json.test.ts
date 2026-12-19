import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { canonicalJson, sameJson } from "./canonical-json.ts";

describe(canonicalJson.name, () => {
  it("sorts keys at every depth and leaves undefined members out", () => {
    assert.strictEqual(
      canonicalJson({ b: [{ z: 1, a: null }], a: "x", c: undefined }),
      '{"a":"x","b":[{"a":null,"z":1}]}',
    );
    assert.strictEqual(sameJson({ a: 1, b: 2 }, { b: 2, a: 1 }), true);
    assert.strictEqual(sameJson([1, 2], [2, 1]), false);
  });
});
