import { BREADCRUMB_BLOCK_KEY, TOC_BLOCK_KEY } from "./dialect-node-keys.ts";
import type { LeafDirectiveName } from "./markdown/directive-names.ts";

/** The block each leaf directive reads as, and back. */
export const LEAF_BLOCK_KEYS = {
  breadcrumb: BREADCRUMB_BLOCK_KEY,
  toc: TOC_BLOCK_KEY,
} as const satisfies Record<LeafDirectiveName, string>;
