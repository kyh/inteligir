import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { atEnd } from "./follow-end.ts";

const VIEW = 600;
const CONTENT = 2000;
const END = CONTENT - VIEW;

describe("whether a scroll rests at its end", () => {
  it("is at the end on its last point, past it and within a line of it", () => {
    assert.strictEqual(atEnd({ contentHeight: CONTENT, offset: END, viewportHeight: VIEW }), true);
    assert.strictEqual(
      atEnd({ contentHeight: CONTENT, offset: END + 34, viewportHeight: VIEW }),
      true,
    );
    assert.strictEqual(
      atEnd({ contentHeight: CONTENT, offset: END - 20, viewportHeight: VIEW }),
      true,
    );
  });

  it("is not once the reader has scrolled up by more than a line", () => {
    assert.strictEqual(
      atEnd({ contentHeight: CONTENT, offset: END - 40, viewportHeight: VIEW }),
      false,
    );
    assert.strictEqual(atEnd({ contentHeight: CONTENT, offset: 0, viewportHeight: VIEW }), false);
  });

  it("holds content shorter than the view all at its end", () => {
    assert.strictEqual(atEnd({ contentHeight: 300, offset: 0, viewportHeight: VIEW }), true);
  });

  it("is not once a reply grows under a reader who rested at the end", () => {
    assert.strictEqual(
      atEnd({ contentHeight: CONTENT + 200, offset: END, viewportHeight: VIEW }),
      false,
    );
  });
});
