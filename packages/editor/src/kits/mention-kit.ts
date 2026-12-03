import { KEYS } from "platejs";
import { MentionInputPlugin, MentionPlugin } from "@platejs/mention/react";

export const MentionKit = [
  MentionPlugin.configure({
    options: {
      trigger: "[",
      triggerPreviousCharPattern: /^\[$/u,
      triggerQuery: (editor) =>
        !editor.api.some({ match: { type: editor.getType(KEYS.codeBlock) } }),
    },
  }),
  MentionInputPlugin,
];
