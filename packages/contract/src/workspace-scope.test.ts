import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fileScopeSchema, workspaceScopeSchema, listedScope } from "./workspace-scope.ts";
import type { WorkspaceScope } from "./workspace-scope.ts";

describe("a workspace scope", () => {
  it("is all of the workspace, a folder by its id, or Deleted", () => {
    const scopes: WorkspaceScope[] = [
      { kind: "all" },
      { parentId: "01a0f4c2-c400-78d9-a955-7935ec13d6d5", kind: "parent" },
      { kind: "deleted" },
    ];

    for (const scope of scopes) {
      assert.deepStrictEqual(workspaceScopeSchema.parse(scope), scope);
    }

    assert.strictEqual(workspaceScopeSchema.validate({ parentId: "", kind: "parent" }), false);
    assert.strictEqual(workspaceScopeSchema.validate({ kind: "parent", path: "Reading" }), false);
  });

  it("refuses a folder by anything but its id, wherever a scope is read", () => {
    const refused = [
      { parentId: "Reading", kind: "parent" },
      { parentId: "01a0f4c2-c400-78d9-a955", kind: "parent" },
    ];

    for (const scope of refused) {
      assert.strictEqual(workspaceScopeSchema.validate(scope), false);
      assert.strictEqual(fileScopeSchema.validate(scope), false);
    }
  });

  it("never names Deleted where it lists files, since nothing there is a workspace file", () => {
    assert.strictEqual(fileScopeSchema.validate({ kind: "deleted" }), false);
    assert.strictEqual(fileScopeSchema.validate({ kind: "tag", tag: "design" }), false);
    assert.strictEqual(workspaceScopeSchema.validate({ kind: "unsorted" }), false);
  });
});

describe("a scope as the workspace reads it now", () => {
  it("reads a folder the workspace no longer lists as every file, and keeps one it holds", () => {
    const reading = { id: "01a0f4c2-c400-78d9-a955-7935ec13d6d5" };
    assert.deepStrictEqual(listedScope({ parentId: "gone", kind: "parent" }, [reading]), {
      kind: "all",
    });
    assert.deepStrictEqual(listedScope({ parentId: "gone", kind: "parent" }, []), { kind: "all" });
    const held: WorkspaceScope = { parentId: reading.id, kind: "parent" };
    assert.strictEqual(listedScope(held, [reading]), held);
  });
});
