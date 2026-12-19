import { ElementApi, RangeApi, createSlateEditor, normalizeNodeId } from "platejs";
import type { Descendant } from "platejs";

import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import type { WorkspaceSection } from "@repo/contract/workspace/workspace-nodes";

import { BASE_KIT } from "@repo/editor/headless/kits/base-kit";

import { readElement } from "./element-block.ts";
import { sectionOf, sectioned } from "@repo/editor/headless/kits/note-section";

export const editorValueOf = (blocks: readonly BodyBlock[]) => {
  const elements =
    blocks.length > 0
      ? blocks.map(({ block, section }) => sectioned(block, section))
      : [{ children: [{ text: "" }], section: "note", type: "p" }];

  const editor = createSlateEditor({
    nodeId: true,
    plugins: BASE_KIT,
    value: normalizeNodeId(elements),
  });

  const sources = editor.children.flatMap((node, index) => {
    const range = editor.api.range([index]);

    return range === undefined
      ? []
      : [{ ref: editor.api.rangeRef(range), section: sectionOf(node) }];
  });

  editor.tf.normalize({ force: true });
  const spans = sources.map(({ ref, section }) => ({ range: ref.unref(), section }));
  let section: WorkspaceSection = "note";

  return editor.children.map((node, index) => {
    const span = spans.find(({ range }) => range !== null && RangeApi.includes(range, [index]));
    section = span?.section ?? section;

    return sectioned(node, section);
  });
};

/**
 * An editor's value as the blocks a save sends: whole, or partial when a block grew past what one
 * block holds, which the store would drop though it is on screen. An element no store takes at all
 * is left out either way.
 */
export type BodyReading =
  | { readonly kind: "whole"; readonly blocks: BodyBlock[] }
  | { readonly kind: "partial"; readonly blocks: BodyBlock[] };

export const bodyOfValue = (value: readonly Descendant[]) => {
  const blocks: BodyBlock[] = [];
  let partial = false;

  for (const node of value) {
    if (ElementApi.isElement(node)) {
      const reading = readElement(node);

      if (reading.kind === "block") {
        blocks.push({ block: reading.block, section: sectionOf(node) });
      }

      partial ||= reading.kind === "too-large";
    }
  }

  const reading: BodyReading = partial ? { blocks, kind: "partial" } : { blocks, kind: "whole" };

  return reading;
};
