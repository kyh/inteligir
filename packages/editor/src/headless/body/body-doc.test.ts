import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as Y from "yjs";

import type { BodyBlock } from "@repo/contract/workspace/derive-file";

import {
  bodyOfDoc,
  docOfState,
  layBlocksOnDoc,
  seedDoc,
  stateOfDoc,
  updateSince,
  vectorOfDoc,
} from "@repo/editor/headless/body/body-doc";
import { bodyOfValue, editorValueOf } from "@repo/editor/headless/body/note-blocks";
import { SECTIONED } from "../../test-support/stored-corpus.test-utils.ts";

const para = (id: string, text: string) =>
  ({ block: { children: [{ text }], id, type: "p" }, section: "note" }) satisfies BodyBlock;

const blocksOf = (doc: Y.Doc) => bodyOfDoc(doc).blocks;

describe("a note's body as one shared document", () => {
  it("holds every stored block, section and all, as the editor reads them", () => {
    const held = bodyOfValue(editorValueOf(SECTIONED)).blocks;

    assert.deepStrictEqual(blocksOf(docOfState(stateOfDoc(seedDoc(held)))), held);
  });

  it("lays blocks written elsewhere over only what changed, keeping a device's typing", () => {
    const server = seedDoc([para("a", "one"), para("b", "two"), para("c", "three")]);
    const device = docOfState(stateOfDoc(server));
    const typed = blocksOf(device).with(2, para("c", "three and more"));
    layBlocksOnDoc(device, typed);

    assert.strictEqual(
      layBlocksOnDoc(server, [
        para("a", "one, by the agent"),
        para("b", "two"),
        para("c", "three"),
      ]),
      true,
    );
    Y.applyUpdate(server, updateSince(device, vectorOfDoc(server)));
    Y.applyUpdate(device, updateSince(server, vectorOfDoc(device)));

    const merged = [para("a", "one, by the agent"), para("b", "two"), para("c", "three and more")];
    assert.deepStrictEqual(blocksOf(server), merged);
    assert.deepStrictEqual(blocksOf(device), merged);
  });

  it("changes nothing when the blocks are what it holds", () => {
    const blocks = [para("a", "one"), para("b", "two")];

    assert.strictEqual(layBlocksOnDoc(seedDoc(blocks), blocks), false);
  });

  it("lays an empty body and blocks added at either end", () => {
    const doc = seedDoc([para("a", "one")]);
    layBlocksOnDoc(doc, [para("z", "first"), para("a", "one"), para("y", "last")]);

    assert.deepStrictEqual(blocksOf(doc), [
      para("z", "first"),
      para("a", "one"),
      para("y", "last"),
    ]);
  });
});
