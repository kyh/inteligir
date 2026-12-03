import {
  BoldRules,
  CodeRules,
  HighlightRules,
  ItalicRules,
  MarkComboRules,
  StrikethroughRules,
} from "@platejs/basic-nodes";
import {
  BoldPlugin,
  CodePlugin,
  HighlightPlugin,
  ItalicPlugin,
  StrikethroughPlugin,
  UnderlinePlugin,
} from "@platejs/basic-nodes/react";

import { KEYS } from "platejs";

import { markPluginShortcuts } from "@repo/editor/mark-shortcuts";

export const BasicMarksKit = [
  BoldPlugin.configure({
    inputRules: [BoldRules.markdown(), MarkComboRules.markdown({ variant: "boldItalic" })],
    shortcuts: markPluginShortcuts(KEYS.bold),
  }),
  ItalicPlugin.configure({
    inputRules: [ItalicRules.markdown(), ItalicRules.markdown({ variant: "_" })],
    shortcuts: markPluginShortcuts(KEYS.italic),
  }),
  UnderlinePlugin.configure({ shortcuts: markPluginShortcuts(KEYS.underline) }),
  StrikethroughPlugin.configure({
    inputRules: [StrikethroughRules.markdown()],
  }),
  CodePlugin.configure({
    inputRules: [CodeRules.markdown()],
  }),
  HighlightPlugin.configure({
    inputRules: [HighlightRules.markdown()],
    shortcuts: markPluginShortcuts(KEYS.highlight),
  }),
];
