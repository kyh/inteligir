import type { Path, SlateEditor } from "platejs";

import { SYNCED_BLOCK_KEY } from "@repo/editor/headless/dialect-node-keys";
import { stringProp } from "@repo/editor/headless/node-props";
import { OpenFilePlugin } from "@repo/editor/open-file";

/**
 * The text that pastes as a synced copy of the first chosen block, or null when the block has no
 * id yet. Copying a synced copy points at its original, so copies never chain.
 */
export const syncedCopyText = (editor: SlateEditor, paths: readonly Path[]) => {
  const [first] = paths;
  const block = first === undefined ? undefined : editor.children[first[0] ?? -1];

  if (block === undefined) {
    return null;
  }

  const fileId = editor.getOption(OpenFilePlugin, "fileId") ?? undefined;

  const [file, id] =
    block.type === SYNCED_BLOCK_KEY
      ? [stringProp(block, "fileId"), stringProp(block, "blockId")]
      : [fileId, stringProp(block, "id")];

  if (file === undefined || file === "" || id === undefined) {
    return null;
  }

  return `::synced{block="${id}" file="${file}"}`;
};
