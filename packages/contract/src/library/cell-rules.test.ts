import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ItemKind } from "../items/item-kind.ts";
import { organized, parentRefusal } from "./cell-rules.ts";
import type { ParentReader } from "./cell-rules.ts";
import { noteFixture } from "../test-support/library-items.test-utils.ts";

const TOP = "01890a5d-ac96-774b-bcce-b302099a8001";
const UNDER = "01890a5d-ac96-774b-bcce-b302099a8002";
const GONE = "01890a5d-ac96-774b-bcce-b302099a8003";
const NEW = "01890a5d-ac96-774b-bcce-b302099a8004";
const LIST = "01890a5d-ac96-774b-bcce-b302099a8005";
const NOTE = "01890a5d-ac96-774b-bcce-b302099a8006";

const node = (kind: ItemKind, parentId: string | null, deletedAt: number | null = null) => ({
  deletedAt,
  kind,
  parentId,
});

const held = new Map([
  [TOP, node("folder", null)],
  [UNDER, node("folder", TOP)],
  [GONE, node("folder", null, 5)],
  [LIST, node("list", TOP)],
  [NOTE, node("note", LIST)],
]);

const reader: ParentReader = { item: (id) => held.get(id) ?? null };

describe("a parent an item is filed under", () => {
  it("takes the root and any live parent that holds the item's kind", () => {
    assert.strictEqual(parentRefusal(reader, { id: NEW, kind: "link" }, null), null);
    assert.strictEqual(parentRefusal(reader, { id: NEW, kind: "note" }, LIST), null);
    assert.strictEqual(parentRefusal(reader, { id: NEW, kind: "link" }, NOTE), null);
    assert.strictEqual(parentRefusal(reader, { id: NEW, kind: "list" }, UNDER), null);
  });

  it("refuses a parent gone or deleted, under itself, or of a kind that holds no such child", () => {
    assert.strictEqual(parentRefusal(reader, { id: NEW, kind: "note" }, GONE), "not-found");
    assert.strictEqual(parentRefusal(reader, { id: NEW, kind: "note" }, NEW), "not-found");
    assert.strictEqual(parentRefusal(reader, { id: TOP, kind: "folder" }, UNDER), "conflict");
    assert.strictEqual(parentRefusal(reader, { id: NEW, kind: "folder" }, LIST), "conflict");
    assert.strictEqual(parentRefusal(reader, { id: NEW, kind: "list" }, NOTE), "conflict");
  });
});

describe(organized.name, () => {
  const fields = noteFixture({ pinnedAt: 5, tags: ["Foo", "bar"] });

  it("respells a tag taken out and put back where it stood, and keeps when a pin was made", () => {
    const input = { addTags: ["foo", "BAR", "new"], ids: [], pinned: true, removeTags: ["Foo"] };
    assert.deepStrictEqual(organized(fields, input, undefined, 9), {
      ...fields,
      tags: ["foo", "bar", "new"],
    });
  });

  it("leaves what it was not asked to change", () => {
    assert.deepStrictEqual(organized(fields, { ids: [] }, undefined, 9), fields);
    assert.deepStrictEqual(organized(fields, { ids: [], pinned: false }, null, 9), {
      ...fields,
      pinnedAt: null,
    });
  });
});
