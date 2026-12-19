import { SlashInputPlugin, SlashPlugin } from "@platejs/slash-command/react";
import { KEYS } from "platejs";

import { EmbedPromptPlugin } from "@repo/editor/embed-prompt";
import { ViewPromptPlugin } from "@repo/editor/view-prompt";

export const SlashKit = [
  SlashPlugin.configure({
    options: {
      triggerQuery: (editor) =>
        !editor.api.some({ match: { type: editor.getType(KEYS.codeBlock) } }),
    },
  }),
  SlashInputPlugin,
  EmbedPromptPlugin,
  ViewPromptPlugin,
];
