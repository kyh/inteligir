import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { saveFolderOf, scopeTitle } from "./library-labels.ts";

const FOLDER = "0199a4c2-0000-7000-8000-0000000000f1";

describe("what a device calls a scope", () => {
  it("titles a header, every item by the name the device gives it", () => {
    const folders = [{ id: FOLDER, title: "Reading" }];
    assert.strictEqual(scopeTitle({ kind: "all" }, folders, "Library"), "Library");
    assert.strictEqual(
      scopeTitle({ parentId: FOLDER, kind: "parent" }, folders, "Library"),
      "Reading",
    );
    assert.strictEqual(scopeTitle({ kind: "unsorted" }, folders, "Library"), "Unsorted");
    assert.strictEqual(scopeTitle({ kind: "tag", tag: "papers" }, [], "Library"), "#papers");
  });

  it("saves where a folder is shown, and in Unsorted from every other scope", () => {
    assert.strictEqual(saveFolderOf({ parentId: FOLDER, kind: "parent" }), FOLDER);
    assert.strictEqual(saveFolderOf({ kind: "tag", tag: "papers" }), null);
  });
});
