import { ITEM_FIELD_CAPS } from "./item-field-caps.ts";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fieldLine, savedFacts } from "./saved-facts.ts";

describe("a page's facts as an item keeps them", () => {
  it("trims each, clips it to its field's cap, and keeps nothing for a blank one", () => {
    assert.strictEqual(fieldLine("  A. Writer \n"), "A. Writer");
    assert.strictEqual(fieldLine("   "), null);
    assert.strictEqual(fieldLine(null), null);
    assert.strictEqual(
      fieldLine("x".repeat(ITEM_FIELD_CAPS.line + 5))?.length,
      ITEM_FIELD_CAPS.line,
    );
    assert.deepStrictEqual(
      savedFacts({
        author: " A. Writer ",
        description: ` ${"d".repeat(ITEM_FIELD_CAPS.description + 1)} `,
        lang: "",
        published: null,
        site: "Pages",
      }),
      {
        author: "A. Writer",
        description: "d".repeat(ITEM_FIELD_CAPS.description),
        lang: null,
        published: null,
        site: "Pages",
      },
    );
    assert.partialDeepStrictEqual(
      savedFacts({ author: null, description: "  ", lang: null, published: null, site: null }),
      { description: null },
    );
  });
});
