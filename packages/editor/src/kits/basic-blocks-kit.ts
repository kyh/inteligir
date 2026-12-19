import { BlockquoteRules, HeadingRules, HorizontalRuleRules } from "@platejs/basic-nodes";
import {
  BlockquotePlugin,
  H1Plugin,
  H2Plugin,
  H3Plugin,
  H4Plugin,
  H5Plugin,
  H6Plugin,
  HorizontalRulePlugin,
} from "@platejs/basic-nodes/react";
import { ElementApi, KEYS, createBlockStartInputRule } from "platejs";
import { ParagraphPlugin } from "platejs/react";

import { alertVariantSchema } from "@repo/contract/workspace/workspace-nodes";
import type { AlertVariant } from "@repo/contract/workspace/workspace-nodes";

const alertInputRule = createBlockStartInputRule<{ alert: AlertVariant }>({
  apply: ({ editor, getBlockEntry }, match) => {
    const line = getBlockEntry()?.[1];
    const quote = line?.at(-1) === 0 ? editor.api.parent(line) : undefined;

    if (
      quote === undefined ||
      !ElementApi.isElement(quote[0]) ||
      quote[0].type !== editor.getType(KEYS.blockquote)
    ) {
      return false;
    }

    editor.tf.delete({ at: match.range });
    editor.tf.setNodes({ alert: match.alert }, { at: quote[1] });

    return true;
  },
  match: /^\[!/u,
  resolveMatch: ({ text }) => {
    const alert = alertVariantSchema.safeParse(text.slice(2).toUpperCase());

    return alert.success ? { alert: alert.data } : undefined;
  },
  trigger: "]",
});

export const BasicBlocksKit = [
  ParagraphPlugin.extend(() => ({ shortcuts: { toggleParagraph: null } })),
  H1Plugin.configure({ inputRules: [HeadingRules.markdown()] }),
  H2Plugin.configure({ inputRules: [HeadingRules.markdown()] }),
  H3Plugin.configure({ inputRules: [HeadingRules.markdown()] }),
  H4Plugin,
  H5Plugin,
  H6Plugin,
  BlockquotePlugin.configure({ inputRules: [BlockquoteRules.markdown(), alertInputRule] }),
  HorizontalRulePlugin.configure({ inputRules: [HorizontalRuleRules.markdown()] }),
];
