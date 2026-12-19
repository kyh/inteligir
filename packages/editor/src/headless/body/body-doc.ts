import { slateNodesToInsertDelta, yTextToSlateElement } from "@slate-yjs/core";
import * as Y from "yjs";

import type { BodyDocs } from "@repo/contract/workspace/body-docs";
import { sameBody } from "@repo/contract/workspace/derive-file";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { ElementApi } from "platejs";

import { sectionOf } from "@repo/editor/headless/kits/note-section";

import { readElement } from "./element-block.ts";
import { bodyOfValue, editorValueOf } from "./note-blocks.ts";

// A note's body is one Yjs document: its top-level elements, each an embedded element under one
// root, are the blocks. Devices and the server merge updates to it, so nobody's typing is refused
// as stale (docs/adr/0013).
const ROOT = "content";

export const bodyRootOf = (doc: Y.Doc) => doc.get(ROOT, Y.XmlText);

export const docOfState = (state: Uint8Array | null) => {
  const doc = new Y.Doc();

  if (state !== null) {
    Y.applyUpdate(doc, state);
  }

  return doc;
};

// slate-yjs reads an empty root as one empty text, which is no block.
const valueOfDoc = (doc: Y.Doc) => {
  const root = bodyRootOf(doc);

  return root.length === 0 ? [] : yTextToSlateElement(root).children;
};

export const bodyOfDoc = (doc: Y.Doc) => bodyOfValue(valueOfDoc(doc));

export const seedDoc = (blocks: readonly BodyBlock[]) => {
  const doc = new Y.Doc();
  bodyRootOf(doc).applyDelta(slateNodesToInsertDelta(editorValueOf(blocks)));

  return doc;
};

// Each top-level element as the block the store keeps, or null for one it would not take.
const blocksAt = (value: readonly unknown[]) =>
  value.map((node) => {
    if (!ElementApi.isElement(node)) {
      return null;
    }

    const reading = readElement(node);

    return reading.kind === "block"
      ? ({ block: reading.block, section: sectionOf(node) } satisfies BodyBlock)
      : null;
  });

const sameAt = (a: BodyBlock | null | undefined, b: BodyBlock | null | undefined) =>
  a !== null && a !== undefined && b !== null && b !== undefined && sameBody([a], [b]);

/**
 * Lays blocks written outside the document (the agent, an undo, a fill) onto it, replacing the
 * shortest run of top-level elements that differ, so a device's concurrent typing elsewhere in
 * the note survives the merge.
 */
export const layBlocksOnDoc = (doc: Y.Doc, blocks: readonly BodyBlock[]) => {
  const now = valueOfDoc(doc);
  const next = editorValueOf(blocks);
  const held = blocksAt(now);
  const wanted = blocksAt(next);
  let start = 0;

  while (start < now.length && start < next.length && sameAt(held[start], wanted[start])) {
    start += 1;
  }

  let end = 0;

  while (
    end < now.length - start &&
    end < next.length - start &&
    sameAt(held[now.length - 1 - end], wanted[next.length - 1 - end])
  ) {
    end += 1;
  }

  const removed = now.length - start - end;
  const inserted = next.slice(start, next.length - end);

  if (removed === 0 && inserted.length === 0) {
    return false;
  }

  doc.transact(() => {
    const root = bodyRootOf(doc);

    if (removed > 0) {
      root.delete(start, removed);
    }

    if (inserted.length > 0) {
      root.applyDelta([
        ...(start > 0 ? [{ retain: start }] : []),
        ...slateNodesToInsertDelta(inserted),
      ]);
    }
  });

  return true;
};

export const applyToDoc = (doc: Y.Doc, update: Uint8Array, origin?: symbol) => {
  Y.applyUpdate(doc, update, origin);
};

export const stateOfDoc = (doc: Y.Doc) => Y.encodeStateAsUpdate(doc);

export const vectorOfDoc = (doc: Y.Doc) => Y.encodeStateVector(doc);

export const updateSince = (doc: Y.Doc, vector: Uint8Array) => Y.encodeStateAsUpdate(doc, vector);

// An update with no structs and no deletions: what `updateSince` answers when nothing is missing.
const isEmptyUpdate = (update: Uint8Array) => update.length <= 2;

export const BODY_DOCS: BodyDocs = {
  lay: (held, blocks) => {
    const doc = docOfState(held);

    return layBlocksOnDoc(doc, blocks) ? stateOfDoc(doc) : held;
  },
  merge: (held, blocks, update) => {
    // A note a device made offline arrives with the first block it typed into; seeding an empty
    // note's own first block as well would leave two.
    const adopts = held === null && blocks.length === 0 && !isEmptyUpdate(update);
    let doc = new Y.Doc();

    if (held !== null) {
      doc = docOfState(held);
    } else if (!adopts) {
      doc = seedDoc(blocks);
    }

    const state = held ?? stateOfDoc(doc);

    if (isEmptyUpdate(update)) {
      return { held: state, merged: null };
    }

    applyToDoc(doc, update);
    const reading = bodyOfDoc(doc);

    return {
      held: state,
      merged: { blocks: reading.kind === "whole" ? reading.blocks : null, state: stateOfDoc(doc) },
    };
  },
  reply: (state, vector) => {
    const doc = docOfState(state);

    return { update: updateSince(doc, vector), vector: vectorOfDoc(doc) };
  },
};
