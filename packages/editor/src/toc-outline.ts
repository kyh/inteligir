import { ElementApi, KEYS, NodeApi } from "platejs";
import type { Path, SlateEditor, TElement } from "platejs";

import { shownText } from "@repo/editor/shown-text";

export const HEADING_RANK = new Map<string, number>([
  [KEYS.h1, 1],
  [KEYS.h2, 2],
  [KEYS.h3, 3],
]);

export interface HeadingItem {
  id: string;
  path: Path;
  depth: number;
  title: string;
}

interface BlockHeading {
  relative: Path;
  depth: number;
  title: string;
}

const headingsByBlock = new WeakMap<TElement, readonly BlockHeading[]>();

const blockHeadings = (editor: SlateEditor, block: TElement) => {
  const cached = headingsByBlock.get(block);

  if (cached !== undefined) {
    return cached;
  }

  const found: BlockHeading[] = [];

  for (const [node, relative] of NodeApi.nodes(block, {
    pass: ([n]) =>
      ElementApi.isElement(n) && (editor.api.isVoid(n) || editor.api.isElementReadOnly(n)),
  })) {
    const depth = ElementApi.isElement(node) ? HEADING_RANK.get(node.type) : undefined;
    const title = depth === undefined ? "" : shownText(node).trim();

    if (depth !== undefined && title) {
      found.push({ depth, relative, title });
    }
  }

  headingsByBlock.set(block, found);

  return found;
};

export const collectHeadings = (editor: SlateEditor) =>
  editor.children.flatMap((block, index) =>
    blockHeadings(editor, block).map(({ depth, relative, title }) => {
      const path = [index, ...relative];

      return { depth, id: path.join("."), path, title };
    }),
  );

export const TOC_RAIL_CAP = 20;

export const railWindow = (count: number, activeIndex: number) => {
  const active = Math.max(0, Math.min(activeIndex, count - 1));
  const start = Math.max(0, active - TOC_RAIL_CAP + 1);

  return { end: start + TOC_RAIL_CAP, start };
};
