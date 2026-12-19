import { createSlatePlugin } from "platejs";

import {
  BREADCRUMB_BLOCK_KEY,
  BUTTON_BLOCK_KEY,
  SYNCED_BLOCK_KEY,
  TOC_BLOCK_KEY,
  VIEW_BLOCK_KEY,
} from "@repo/editor/headless/dialect-node-keys";

export const tocBasePlugin = createSlatePlugin({
  key: TOC_BLOCK_KEY,
  node: { isElement: true, isVoid: true },
});

export const breadcrumbBasePlugin = createSlatePlugin({
  key: BREADCRUMB_BLOCK_KEY,
  node: { isElement: true, isVoid: true },
});

export const viewBlockBasePlugin = createSlatePlugin({
  key: VIEW_BLOCK_KEY,
  node: { isElement: true, isVoid: true },
});

export const syncedBlockBasePlugin = createSlatePlugin({
  key: SYNCED_BLOCK_KEY,
  node: { isElement: true, isVoid: true },
});

export const buttonBlockBasePlugin = createSlatePlugin({
  key: BUTTON_BLOCK_KEY,
  node: { isElement: true, isVoid: true },
});

export const LeafBlocksBaseKit = [
  tocBasePlugin,
  breadcrumbBasePlugin,
  viewBlockBasePlugin,
  syncedBlockBasePlugin,
  buttonBlockBasePlugin,
];
