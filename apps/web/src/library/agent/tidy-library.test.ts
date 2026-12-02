import { agentViewContextSchema } from "@repo/contract/library/library-wire";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { TIDY_VIEW_CONTEXT, tidyMessage } from "./tidy-library.ts";

describe("Tidy my library", () => {
  it("asks the same request whatever the library's rules, and adds what the person typed", () => {
    const bare = tidyMessage("  ");
    assert.ok(bare.includes("Unsorted"));
    assert.doesNotMatch(bare, /rules/iu);
    assert.strictEqual(tidyMessage(" Leave recipes alone. "), `${bare}\n\nLeave recipes alone.`);
  });

  it("is asked from Unsorted, a screen the cell takes", () => {
    assert.deepStrictEqual(agentViewContextSchema.parse(TIDY_VIEW_CONTEXT), TIDY_VIEW_CONTEXT);
  });
});
