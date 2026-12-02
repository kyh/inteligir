import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isViewAt,
  libraryHref,
  parseLibraryAddress,
  scopeAddress,
  viewAddress,
} from "./library-address.ts";

const FOLDER = "01a0f4c2-c400-78d9-a955-7935ec13d6d5";

const scopeAt = (search: string) =>
  parseLibraryAddress("/library", new URLSearchParams(search)).scope;

describe("the tab's address", () => {
  it("names a scope by one parameter, and reads back as the address it was written as", () => {
    for (const search of [`folder=${FOLDER}`, "tag=design", "scope=unsorted", "scope=deleted"]) {
      const address = parseLibraryAddress("/library", new URLSearchParams(search));
      assert.strictEqual(libraryHref(address), `/library?${search}`);
    }
  });

  it("links a scope with nothing open over it by its one parameter, All items by none", () => {
    assert.strictEqual(
      libraryHref(scopeAddress({ parentId: FOLDER, kind: "parent" })),
      `/library?folder=${FOLDER}`,
    );
    assert.strictEqual(libraryHref(scopeAddress({ kind: "deleted" })), "/library?scope=deleted");
    assert.strictEqual(libraryHref(scopeAddress({ kind: "all" })), "/library");
  });

  it("reads a scope the listing would refuse as no scope", () => {
    assert.deepStrictEqual(scopeAt("folder=Reading"), { kind: "all" });
    assert.deepStrictEqual(scopeAt(`tag=${"t".repeat(1001)}`), { kind: "all" });
    assert.deepStrictEqual(scopeAt("scope=everything"), { kind: "all" });
    assert.deepStrictEqual(scopeAt(`folder=${FOLDER}&tag=design`), { kind: "all" });
  });

  it("carries a search's words beside its scope and kind, and none blank", () => {
    const address = parseLibraryAddress(
      "/library",
      new URLSearchParams("tag=design&kind=pdf&q=grid"),
    );

    assert.partialDeepStrictEqual(address, { kind: "pdf", words: "grid" });
    assert.strictEqual(libraryHref(address), "/library?tag=design&kind=pdf&q=grid");
    assert.strictEqual(parseLibraryAddress("/library", new URLSearchParams("q=%20")).words, null);
  });

  it("opens a saved view at its address, and lights it there alone", () => {
    const view = {
      id: FOLDER,
      kinds: ["pdf" as const],
      name: "Grid papers",
      scope: { kind: "tag" as const, tag: "design" },
      words: "grid",
    };

    const at = viewAddress(view);
    assert.strictEqual(libraryHref(at), "/library?tag=design&kind=pdf&q=grid");
    assert.strictEqual(isViewAt(view, at), true);
    assert.strictEqual(isViewAt(view, { ...at, words: null }), false);
    assert.strictEqual(isViewAt(view, { ...at, openItem: FOLDER }), false);
  });
});
