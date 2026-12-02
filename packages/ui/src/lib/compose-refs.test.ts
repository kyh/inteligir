import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createRef } from "react";

import { composeRefs } from "./compose-refs.ts";

describe(composeRefs.name, () => {
  it("writes the node into every shape a Ref can take", () => {
    const box = createRef<string>();
    const seen: (string | null)[] = [];

    const composed = composeRefs<string>(box, (node) => {
      seen.push(node);
    });

    composed("node");
    assert.strictEqual(box.current, "node");
    assert.deepStrictEqual(seen, ["node"]);

    composed(null);
    assert.strictEqual(box.current, null);
    assert.deepStrictEqual(seen, ["node", null]);
  });

  it("writes a lone box through, so a forwarded ref can reach an element it does not name", () => {
    const box = createRef<string>();
    composeRefs<string>(box)("node");
    assert.strictEqual(box.current, "node");
  });
});
