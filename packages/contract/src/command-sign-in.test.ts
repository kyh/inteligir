import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { shownCode, typedCode } from "./command-sign-in.ts";

describe(shownCode.name, () => {
  it("splits an eight-letter code in two, however it was typed", () => {
    assert.strictEqual(shownCode("WWQYSYBT"), "WWQY-SYBT");
    assert.strictEqual(shownCode("wwqy sybt"), "WWQY-SYBT");
  });

  it("leaves a code of another length whole", () => {
    assert.strictEqual(shownCode("abc"), "ABC");
  });
});

describe(typedCode.name, () => {
  it("keeps only the letters and digits, in capitals", () => {
    assert.strictEqual(typedCode(" wwqy-sybt "), "WWQYSYBT");
  });
});
