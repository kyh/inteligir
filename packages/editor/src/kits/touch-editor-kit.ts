import { EditorShortcutsKit } from "@repo/editor/editor-shortcuts";
import { BlockPlaceholderKit } from "@repo/editor/kits/block-placeholder-kit";
import { CONTENT_KIT } from "@repo/editor/kits/editor-kit";
import { RichBlockLockKit } from "@repo/editor/nodes/rich-block-lock";
import { SlashKit } from "@repo/editor/slash-kit";

export const TOUCH_EDITOR_KIT = [
  ...CONTENT_KIT,
  ...RichBlockLockKit,
  ...SlashKit,
  ...EditorShortcutsKit,
  ...BlockPlaceholderKit,
];
