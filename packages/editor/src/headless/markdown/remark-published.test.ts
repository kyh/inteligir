import assert from "node:assert/strict";
import { it } from "node:test";
import remarkDirective from "remark-directive";
import remarkParse from "remark-parse";
import { unified } from "unified";

import { remarkPublished } from "./remark-published.ts";

const published = (markdown: string) => {
  const processor = unified().use(remarkParse).use(remarkDirective).use(remarkPublished);

  return processor.runSync(processor.parse(markdown));
};

it("draws a toggle as a disclosure and leaves out blocks only the app can draw", () => {
  const tree = published(
    [":::toggle[Packing]", "Light.", ":::", "", "::toc", "", "Met :highlight[Ana]."].join("\n"),
  );

  const [toggle, paragraph, ...rest] = tree.children;
  assert.deepStrictEqual(rest, []);
  assert.strictEqual(toggle?.data?.hName, "details");
  assert.ok(toggle?.type === "containerDirective");
  assert.strictEqual(toggle.children[0]?.data?.hName, "summary");
  assert.ok(paragraph?.type === "paragraph");
  assert.strictEqual(paragraph.children[1]?.data?.hName, "mark");
});
