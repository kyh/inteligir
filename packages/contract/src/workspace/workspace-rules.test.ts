import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { FileKind } from "../files/file-kind.ts";
import { organized, parentRefusal } from "./workspace-rules.ts";
import type { ParentReader } from "./workspace-rules.ts";
import { noteFixture } from "../test-support/workspace-files.test-utils.ts";

const TOP = "01890a5d-ac96-774b-bcce-b302099a8001";
const UNDER = "01890a5d-ac96-774b-bcce-b302099a8002";
const GONE = "01890a5d-ac96-774b-bcce-b302099a8003";
const NEW = "01890a5d-ac96-774b-bcce-b302099a8004";
const LIST = "01890a5d-ac96-774b-bcce-b302099a8005";
const NOTE = "01890a5d-ac96-774b-bcce-b302099a8006";

const node = (kind: FileKind, parentId: string | null, deletedAt: number | null = null) => ({
  deletedAt,
  kind,
  parentId,
});

const held = new Map([
  [TOP, node("folder", null)],
  [UNDER, node("folder", TOP)],
  [GONE, node("folder", null, 5)],
  [LIST, node("folder", TOP)],
  [NOTE, node("md", LIST)],
]);

const reader: ParentReader = { file: (id) => held.get(id) ?? null };

describe("a parent a file is filed under", () => {
  it("takes the root and any live folder", () => {
    assert.strictEqual(parentRefusal(reader, NEW, null), null);
    assert.strictEqual(parentRefusal(reader, NEW, LIST), null);
    assert.strictEqual(parentRefusal(reader, NEW, UNDER), null);
  });

  it("refuses a parent gone or deleted, under itself, or no folder", () => {
    assert.strictEqual(parentRefusal(reader, NEW, GONE), "not-found");
    assert.strictEqual(parentRefusal(reader, NEW, NEW), "not-found");
    assert.strictEqual(parentRefusal(reader, TOP, UNDER), "conflict");
    assert.strictEqual(parentRefusal(reader, NEW, NOTE), "conflict");
  });
});

describe(organized.name, () => {
  const fields = noteFixture({ pinnedAt: 5 });

  it("keeps when a pin was made", () => {
    assert.deepStrictEqual(organized(fields, { ids: [], pinned: true }, undefined, 9), fields);
  });

  it("leaves what it was not asked to change", () => {
    assert.deepStrictEqual(organized(fields, { ids: [] }, undefined, 9), fields);
    assert.deepStrictEqual(organized(fields, { ids: [], pinned: false }, null, 9), {
      ...fields,
      pinnedAt: null,
    });
  });
});
