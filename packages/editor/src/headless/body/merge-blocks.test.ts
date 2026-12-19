import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NodeApi } from "platejs";

import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import type { WorkspaceSection } from "@repo/contract/workspace/workspace-nodes";

import { mergeBlocks } from "@repo/editor/headless/body/merge-blocks";

const p = (id: string, text: string, section: WorkspaceSection = "note") =>
  ({
    block: { children: [{ text }], id, type: "p" },
    section,
  }) satisfies BodyBlock;

const BASE = [p("one", "1"), p("two", "2"), p("three", "3")];

const merged = (base: BodyBlock[], mine: BodyBlock[], theirs: BodyBlock[]) => {
  const merge = mergeBlocks(base, mine, theirs);

  if (merge.kind !== "merged") {
    throw new Error(`a conflict over ${merge.blockIds.join(", ")}`);
  }

  return merge.blocks.map(
    ({ block, section }) => `${block.id}:${NodeApi.string(block)}:${section}`,
  );
};

describe("a body merged by block", () => {
  it("keeps both sides' edits to different blocks", () => {
    assert.deepStrictEqual(
      merged(
        BASE,
        [p("one", "1 mine"), p("two", "2"), p("three", "3")],
        [p("one", "1"), p("two", "2"), p("three", "3 theirs")],
      ),
      ["one:1 mine:note", "two:2:note", "three:3 theirs:note"],
    );
  });

  it("takes either side's block when both changed it alike", () => {
    const both = [p("one", "1"), p("two", "two"), p("three", "3")];
    assert.deepStrictEqual(merged(BASE, both, both), [
      "one:1:note",
      "two:two:note",
      "three:3:note",
    ]);
  });

  it("refuses a block both sides changed apart, naming each such block and landing nothing", () => {
    assert.deepStrictEqual(
      mergeBlocks(
        BASE,
        [p("one", "uno"), p("two", "dos"), p("three", "3")],
        [p("one", "un"), p("two", "deux"), p("three", "trois")],
      ),
      { blockIds: ["one", "two"], kind: "conflict" },
    );
  });

  it("counts a block moved to the other section as changed", () => {
    assert.deepStrictEqual(
      mergeBlocks(
        BASE,
        [p("one", "1"), p("two", "2", "article"), p("three", "3")],
        [p("one", "1"), p("two", "2 theirs"), p("three", "3")],
      ),
      { blockIds: ["two"], kind: "conflict" },
    );
    assert.deepStrictEqual(
      merged(BASE, [p("one", "1", "article"), p("two", "2"), p("three", "3")], BASE),
      ["one:1:article", "two:2:note", "three:3:note"],
    );
  });

  it("drops a block one side dropped and the other left, and keeps one the other edited", () => {
    assert.deepStrictEqual(
      merged(
        BASE,
        [p("one", "1"), p("three", "3")],
        [p("one", "1"), p("two", "2"), p("three", "3")],
      ),
      ["one:1:note", "three:3:note"],
    );
    assert.deepStrictEqual(
      merged(
        BASE,
        [p("one", "1"), p("three", "3")],
        [p("one", "1"), p("two", "2 theirs"), p("three", "3")],
      ),
      ["one:1:note", "two:2 theirs:note", "three:3:note"],
    );
    assert.deepStrictEqual(
      merged(
        BASE,
        [p("one", "1"), p("two", "2 mine"), p("three", "3")],
        [p("one", "1"), p("three", "3")],
      ),
      ["one:1:note", "two:2 mine:note", "three:3:note"],
    );
    assert.deepStrictEqual(merged(BASE, [p("one", "1")], [p("one", "1"), p("three", "3")]), [
      "one:1:note",
    ]);
  });

  it("places a block one side added after the block before it there, or at the top", () => {
    assert.deepStrictEqual(
      merged(
        BASE,
        [p("top", "0"), p("one", "1"), p("new", "1.5"), p("two", "2"), p("three", "3")],
        [p("one", "1"), p("two", "2"), p("three", "3"), p("end", "4")],
      ),
      ["top:0:note", "one:1:note", "new:1.5:note", "two:2:note", "three:3:note", "end:4:note"],
    );
  });

  it("places an added block after the nearest block before it that the merge keeps", () => {
    assert.deepStrictEqual(
      merged(
        BASE,
        [p("one", "1"), p("two", "2"), p("new", "2.5"), p("next", "2.6"), p("three", "3")],
        [p("one", "1"), p("three", "3")],
      ),
      ["one:1:note", "new:2.5:note", "next:2.6:note", "three:3:note"],
    );
  });

  it("keeps the side that moved blocks in its order, and theirs when both did", () => {
    const mineMoved = [p("three", "3"), p("one", "1"), p("two", "2")];
    const theirsEdited = [p("one", "1"), p("two", "2 theirs"), p("three", "3")];
    assert.deepStrictEqual(merged(BASE, mineMoved, theirsEdited), [
      "three:3:note",
      "one:1:note",
      "two:2 theirs:note",
    ]);
    assert.deepStrictEqual(merged(BASE, theirsEdited, mineMoved), [
      "three:3:note",
      "one:1:note",
      "two:2 theirs:note",
    ]);
    assert.deepStrictEqual(
      merged(BASE, mineMoved, [p("two", "2"), p("one", "1"), p("three", "3")]),
      ["two:2:note", "one:1:note", "three:3:note"],
    );
  });

  it("answers the other side's body when one side changed nothing", () => {
    const theirs = [p("three", "3"), p("one", "uno"), p("four", "4")];
    assert.deepStrictEqual(merged(BASE, BASE, theirs), [
      "three:3:note",
      "one:uno:note",
      "four:4:note",
    ]);
    assert.deepStrictEqual(merged(BASE, theirs, BASE), [
      "three:3:note",
      "one:uno:note",
      "four:4:note",
    ]);
  });

  it("holds one block both sides added under one id, or refuses it when they differ", () => {
    assert.deepStrictEqual(merged([], [p("new", "n")], [p("new", "n")]), ["new:n:note"]);
    assert.deepStrictEqual(mergeBlocks([], [p("new", "mine")], [p("new", "theirs")]), {
      blockIds: ["new"],
      kind: "conflict",
    });
  });
});
