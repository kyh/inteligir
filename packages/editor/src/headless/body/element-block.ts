import { ElementApi } from "platejs";
import type { Descendant, TElement } from "platejs";

import {
  workspaceBlockSchema,
  storableBlockSchema,
} from "@repo/contract/workspace/workspace-nodes";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";

import { PICKER_INPUT_TYPES } from "@repo/editor/headless/combobox-input";
import { blockId } from "@repo/editor/headless/node-props";

import { namedBlockJson, tidyBlock } from "@repo/editor/headless/codec/read-blocks";

const withoutPickers: (element: TElement) => TElement = (element) => ({
  ...element,
  children: element.children.flatMap<Descendant>((child) => {
    if (!ElementApi.isElement(child)) {
      return [child];
    }

    return PICKER_INPUT_TYPES.includes(child.type) ? [] : [withoutPickers(child)];
  }),
});

type ElementReading =
  | { readonly kind: "block"; readonly block: WorkspaceBlock }
  | { readonly kind: "too-large" }
  | { readonly kind: "unstorable" };

/** An element as the store takes it: its block, or why not, since one too large is words on screen. */
export const readElement = (element: TElement) => {
  const id = blockId(element);

  if (id === undefined) {
    return { kind: "unstorable" } satisfies ElementReading;
  }

  const json = namedBlockJson({ element: tidyBlock(withoutPickers(element)) }, id);
  const parsed = storableBlockSchema.safeParse(json);

  if (parsed.success) {
    return { block: parsed.data, kind: "block" } satisfies ElementReading;
  }

  return {
    kind: workspaceBlockSchema.safeParse(json).success ? "too-large" : "unstorable",
  } satisfies ElementReading;
};

export const blockOfElement = (element: TElement) => {
  const reading: ElementReading = readElement(element);

  return reading.kind === "block" ? reading.block : null;
};
