import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { viewSchema } from "@repo/contract/workspace/views";
import {
  isViewAt,
  workspaceHref,
  parseWorkspaceAddress,
  scopeAddress,
  viewAddress,
} from "./workspace-address.ts";

const FOLDER = "01a0f4c2-c400-78d9-a955-7935ec13d6d5";
const VIEW = "01a0f4c2-c400-78d9-a955-7935ec13d6d6";

const scopeAt = (search: string) =>
  parseWorkspaceAddress("/workspace", new URLSearchParams(search)).scope;

describe("the tab's address", () => {
  it("names a scope by one parameter, and reads back as the address it was written as", () => {
    for (const search of [`folder=${FOLDER}`, "scope=deleted"]) {
      const address = parseWorkspaceAddress("/workspace", new URLSearchParams(search));
      assert.strictEqual(workspaceHref(address), `/workspace?${search}`);
    }
  });

  it("links a scope with nothing open over it by its one parameter, All files by none", () => {
    assert.strictEqual(
      workspaceHref(scopeAddress({ parentId: FOLDER, kind: "parent" })),
      `/workspace?folder=${FOLDER}`,
    );
    assert.strictEqual(
      workspaceHref(scopeAddress({ kind: "deleted" })),
      "/workspace?scope=deleted",
    );
    assert.strictEqual(workspaceHref(scopeAddress({ kind: "all" })), "/workspace");
  });

  it("reads a scope the listing would refuse as no scope", () => {
    assert.deepStrictEqual(scopeAt("folder=Reading"), { kind: "all" });
    assert.deepStrictEqual(scopeAt("scope=everything"), { kind: "all" });
    assert.deepStrictEqual(scopeAt(`folder=${FOLDER}&scope=deleted`), { kind: "all" });
  });

  it("carries a search's words beside its scope and kind, and none blank", () => {
    const address = parseWorkspaceAddress(
      "/workspace",
      new URLSearchParams(`folder=${FOLDER}&kind=pdf&q=grid`),
    );

    assert.partialDeepStrictEqual(address, { kind: "pdf", words: "grid" });
    assert.strictEqual(workspaceHref(address), `/workspace?folder=${FOLDER}&kind=pdf&q=grid`);
    assert.strictEqual(
      parseWorkspaceAddress("/workspace", new URLSearchParams("q=%20")).words,
      null,
    );
  });

  it("opens a view at its folder's address, and lights it there alone", () => {
    const view = viewSchema.parse({
      id: VIEW,
      layout: "board",
      name: "Grid papers",
      source: { folderId: FOLDER, kind: "folder" },
    });

    const at = viewAddress(view);
    assert.strictEqual(workspaceHref(at), `/workspace?folder=${FOLDER}&view=${VIEW}`);
    assert.deepStrictEqual(
      parseWorkspaceAddress("/workspace", new URLSearchParams(`folder=${FOLDER}&view=${VIEW}`)),
      at,
    );
    assert.strictEqual(isViewAt(view, at), true);
    assert.strictEqual(isViewAt(view, { ...at, view: null }), false);
    assert.strictEqual(isViewAt(view, { ...at, openFile: FOLDER }), false);
  });
});
