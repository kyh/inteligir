import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { workspaceItemFieldsSchema } from "./workspace-item.ts";
import { ITEM_FIELD_CAPS } from "../items/item-field-caps.ts";
import { noteFixture } from "../test-support/workspace-items.test-utils.ts";

describe("an item's fields", () => {
  it("hold a note, a saved link and a file", () => {
    assert.strictEqual(workspaceItemFieldsSchema.validate(noteFixture()), true);
    assert.strictEqual(
      workspaceItemFieldsSchema.validate(
        noteFixture({
          kind: "link",
          reading: { at: null, state: "pending" },
          url: "https://example.com/a",
        }),
      ),
      true,
    );
    assert.strictEqual(
      workspaceItemFieldsSchema.validate(
        noteFixture({ kind: "file", originalName: "board.canvas", originalSha: "a".repeat(64) }),
      ),
      true,
    );
  });

  for (const [what, overrides] of [
    ["an address that is not the web's", { url: "ftp://example.com" }],
    ["a tag that is not a tag", { tags: ["has space"] }],
    ["a title past a line", { title: "t".repeat(1001) }],
    ["properties past a quarter megabyte", { properties: { big: "x".repeat(300 * 1024) } }],
    ["a property named by no line", { properties: { ["k".repeat(ITEM_FIELD_CAPS.line + 1)]: 1 } }],
    [
      "more tags than a list holds",
      { tags: Array.from({ length: ITEM_FIELD_CAPS.listEntries + 1 }, (_, i) => `t${String(i)}`) },
    ],
    [
      "short tags past a list's bytes",
      { tags: Array.from({ length: 100 }, (_, i) => `t${String(i)}${"x".repeat(900)}`) },
    ],
    ["a kind no item is", { kind: "parent" }],
    ["an original's name that holds a folder", { originalName: "assets/report.pdf" }],
    ["an original's name that is a folder's own", { originalName: ".." }],
    ["a field no column holds", { colour: "red" }],
  ] as const) {
    it(`refuse ${what}`, () => {
      assert.strictEqual(
        workspaceItemFieldsSchema.validate({ ...noteFixture(), ...overrides }),
        false,
      );
    });
  }
});
