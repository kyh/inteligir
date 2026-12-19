import type { RootContent } from "mdast";
import type { TElement } from "platejs";
import { z } from "zod";

import {
  BREADCRUMB_BLOCK_KEY,
  BUTTON_BLOCK_KEY,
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

const buttonAttributes = z
  .strictObject({
    folder: z.uuid().optional(),
    from: z.uuid().optional(),
    insert: z.uuid().optional(),
    label: z.string().trim().min(1).max(80),
  })
  .refine(
    (each) =>
      (each.insert === undefined || (each.folder === undefined && each.from === undefined)) &&
      (each.from === undefined || each.folder !== undefined),
  );

const BUTTON_PROPS = [
  ["folder", "folderId"],
  ["from", "fromId"],
  ["insert", "insertId"],
] as const;

/** The block each leaf directive reads as, and how its attributes become the block's props. */
export const LEAF_BLOCKS = {
  breadcrumb: bare(BREADCRUMB_BLOCK_KEY),
  button: {
    key: BUTTON_BLOCK_KEY,
    read: (attributes) => {
      const parsed = buttonAttributes.safeParse(attributes);

      if (!parsed.success) {
        return null;
      }

      const { data } = parsed;

      return {
        label: data.label,
        ...Object.fromEntries(
          BUTTON_PROPS.flatMap(([attribute, prop]) => {
            const value = data[attribute];

            return value === undefined ? [] : [[prop, value]];
          }),
        ),
      };
    },
    write: (node) => ({
      label: stringProp(node, "label") ?? "",
      ...Object.fromEntries(
        BUTTON_PROPS.flatMap(([attribute, prop]) => {
          const value = stringProp(node, prop);

          return value === undefined ? [] : [[attribute, value]];
        }),
      ),
    }),
  },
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
