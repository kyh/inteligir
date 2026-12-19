import type { RootContent } from "mdast";
import type { TElement } from "platejs";
import { z } from "zod";

import {
  BREADCRUMB_BLOCK_KEY,
  SYNCED_BLOCK_KEY,
  TOC_BLOCK_KEY,
  VIEW_BLOCK_KEY,
} from "./dialect-node-keys.ts";
import type { LeafDirectiveName } from "./markdown/directive-names.ts";
import { stringProp } from "./node-props.ts";

type DirectiveAttributes = Extract<RootContent, { type: "leafDirective" }>["attributes"];

interface LeafBlock {
  readonly key: string;
  /** The block's own props from the directive's attributes, or null when they aren't its own. */
  readonly read: (attributes: DirectiveAttributes) => Record<string, string> | null;
  readonly write: (node: TElement) => Record<string, string>;
}

const noAttributes = z.strictObject({});

const bare = (key: string) =>
  ({
    key,
    read: (attributes) => (noAttributes.safeParse(attributes ?? {}).success ? {} : null),
    write: () => ({}),
  }) satisfies LeafBlock;

const viewAttributes = z.strictObject({ id: z.uuid() });

const syncedAttributes = z.strictObject({
  block: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/u),
  file: z.uuid(),
});

/** The block each leaf directive reads as, and how its attributes become the block's props. */
export const LEAF_BLOCKS = {
  breadcrumb: bare(BREADCRUMB_BLOCK_KEY),
  synced: {
    key: SYNCED_BLOCK_KEY,
    read: (attributes) => {
      const parsed = syncedAttributes.safeParse(attributes);

      return parsed.success ? { blockId: parsed.data.block, fileId: parsed.data.file } : null;
    },
    write: (node) => ({
      block: stringProp(node, "blockId") ?? "",
      file: stringProp(node, "fileId") ?? "",
    }),
  },
  toc: bare(TOC_BLOCK_KEY),
  view: {
    key: VIEW_BLOCK_KEY,
    read: (attributes) => {
      const parsed = viewAttributes.safeParse(attributes);

      return parsed.success ? { viewId: parsed.data.id } : null;
    },
    write: (node) => ({ id: stringProp(node, "viewId") ?? "" }),
  },
} as const satisfies Record<LeafDirectiveName, LeafBlock>;
