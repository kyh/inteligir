import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { frontmatterYaml } from "@repo/editor/headless/markdown/frontmatter";

import { mdastOf } from "../../test-support/mdast-of.test-utils.ts";

const NOTE_HEADERS = {
  "a BOM": "\uFEFF---\ntitle: t\n---\nbody\n",
  "a BOM and CRLF": "\uFEFF---\r\ntitle: t\r\n---\r\nbody\r\nmore\r\n",
  CRLF: "---\r\ntitle: t\r\ntags:\r\n  - a\r\n---\r\nbody\r\n",
  "an empty block": "---\n---\nbody\n",
  "no block": "body\n",
  "trailing-space fences": "---  \ntitle: t\n---\t\nbody\n",
} satisfies Record<string, string>;

describe("the frontmatter block is the one the scan reads", () => {
  for (const [_, src] of Object.entries(NOTE_HEADERS)) {
    it(`${_}: its yaml is the scan's yaml node`, () => {
      const [first] = mdastOf(src).children;
      assert.strictEqual(frontmatterYaml(src), first?.type === "yaml" ? first.value : null);
    });
  }
});
