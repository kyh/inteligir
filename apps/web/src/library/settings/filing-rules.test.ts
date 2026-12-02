import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FILING_RULES_TEXT } from "./filing-rules.ts";

describe("the starter filing rules", () => {
  it("say Unsorted is no folder, so the rule that keeps filed items still leaves its items to file", () => {
    assert.ok(
      FILING_RULES_TEXT.includes("Unsorted is not a folder: its items are the ones to file."),
    );
    assert.ok(FILING_RULES_TEXT.includes("Never move an item already filed in a folder"));
  });
});
