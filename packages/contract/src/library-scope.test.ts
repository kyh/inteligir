import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { itemScopeSchema, libraryScopeSchema, listedScope } from "./library-scope.ts";
import type { LibraryScope } from "./library-scope.ts";

describe("a library scope", () => {
  it("is all of the library, the inbox, a folder by its id, a tag or Deleted", () => {
    const scopes: LibraryScope[] = [
      { kind: "all" },
      { kind: "inbox" },
      { parentId: "01a0f4c2-c400-78d9-a955-7935ec13d6d5", kind: "parent" },
      { kind: "tag", tag: "design" },
      { kind: "deleted" },
    ];

    for (const scope of scopes) {
      assert.deepStrictEqual(libraryScopeSchema.parse(scope), scope);
    }

    assert.strictEqual(libraryScopeSchema.validate({ parentId: "", kind: "parent" }), false);
    assert.strictEqual(libraryScopeSchema.validate({ kind: "parent", path: "Reading" }), false);
  });

  it("refuses a tag past a line and a folder by anything but its id, wherever a scope is read", () => {
    const refused = [
      { kind: "tag", tag: "t".repeat(1001) },
      { parentId: "Reading", kind: "parent" },
      { parentId: "01a0f4c2-c400-78d9-a955", kind: "parent" },
    ];

    for (const scope of refused) {
      assert.strictEqual(libraryScopeSchema.validate(scope), false);
      assert.strictEqual(itemScopeSchema.validate(scope), false);
    }

    assert.strictEqual(itemScopeSchema.validate({ kind: "tag", tag: "t".repeat(1000) }), true);
  });

  it("never names Deleted where it lists items, since nothing there is a library item", () => {
    assert.strictEqual(itemScopeSchema.validate({ kind: "deleted" }), false);
    assert.strictEqual(itemScopeSchema.validate({ kind: "inbox" }), true);
    assert.strictEqual(libraryScopeSchema.validate({ kind: "unsorted" }), false);
  });
});

describe("a scope as the library reads it now", () => {
  it("reads a folder the library no longer lists as every item, and keeps one it holds", () => {
    const reading = { id: "01a0f4c2-c400-78d9-a955-7935ec13d6d5" };
    assert.deepStrictEqual(listedScope({ parentId: "gone", kind: "parent" }, [reading]), {
      kind: "all",
    });
    assert.deepStrictEqual(listedScope({ parentId: "gone", kind: "parent" }, []), { kind: "all" });
    const held: LibraryScope = { parentId: reading.id, kind: "parent" };
    assert.strictEqual(listedScope(held, [reading]), held);
    const tag: LibraryScope = { kind: "tag", tag: "design" };
    assert.strictEqual(listedScope(tag, []), tag);
  });
});
