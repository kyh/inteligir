import { CodeBlockRules } from "@platejs/code-block";
import { CodeBlockPlugin, CodeLinePlugin, CodeSyntaxPlugin } from "@platejs/code-block/react";
import { common, createLowlight } from "lowlight";

const lowlight = createLowlight(common);

lowlight.registerAlias("plaintext", ["mermaid", "math"]);

export const CodeBlockKit = [
  CodeBlockPlugin.configure({
    inputRules: [CodeBlockRules.markdown({ on: "match" })],
    options: { lowlight },
  }),
  CodeLinePlugin,
  CodeSyntaxPlugin,
];
