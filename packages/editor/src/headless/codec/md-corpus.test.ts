import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ElementApi, KEYS, NodeApi } from "platejs";
import type { TElement } from "platejs";

import { FORMULA_PILL_KEY } from "@repo/editor/headless/dialect-node-keys";

import {
  meaningOf,
  readValue,
  writeValue,
} from "../../test-support/markdown-meaning.test-utils.ts";
import { lettersKept } from "./markdown-doc.ts";

const FIXTURES = fileURLToPath(new URL("../../test-support/fixtures/", import.meta.url));

const PROSE_LIST = Array.from({ length: 30 }, (_, index) => {
  const n = index + 1;

  const lines = [
    `- Meeting at 10:${String(n).padStart(2, "0")} with Ana: review the Q${String((n % 4) + 1)} plan, then ship it.`,
    `- Read "Thinking, Fast and Slow" (ch. ${String(n)}) — *note* the anchoring bias; see https://example.com/${String(n)}.`,
    `- Call @Sam re: invoice #${String(1000 + n)}; costs $${String(n * 3)}.50 and 20% tax.`,
    `- Draft: **why** the cache (L${String(n)}) misses ~${String(n)}% of reads under load.`,
    `- Buy milk, eggs & bread; ask about the 2026-01-${String((n % 28) + 1).padStart(2, "0")} delivery.`,
  ];

  return lines[index % lines.length] ?? "";
}).join("\n");

const CORPUS = [
  ...(["corpus", "frontmatter"] as const).flatMap((dir) =>
    readdirSync(`${FIXTURES}${dir}`)
      .toSorted()
      .map((file) => ({ md: readFileSync(`${FIXTURES}${dir}/${file}`, "utf-8"), name: file })),
  ),
  { md: PROSE_LIST, name: "prose-list" },
];

const KEPT_BELOW_ALL = new Map([
  ["entities.md", 0.4375],
  ["mailto-resource.md", 0.2857],
  ["tag-void-inline.md", 0.8378],
]);

const VOIDS_HELD = new Map<string, readonly string[]>([
  ["date-edges.md", [KEYS.date]],
  ["date-only-paragraph.md", [KEYS.date]],
  ["escaped-constructs.md", []],
  ["list-soft-break-beside-void.md", [FORMULA_PILL_KEY, KEYS.mention]],
  ["soft-break-beside-void.md", [KEYS.date, FORMULA_PILL_KEY, KEYS.img, KEYS.mention]],
  ["tabs.md", [FORMULA_PILL_KEY, KEYS.mention]],
]);

const VOID_TYPES: ReadonlySet<string> = new Set([
  KEYS.date,
  FORMULA_PILL_KEY,
  KEYS.img,
  KEYS.mention,
]);

const voidsIn = (value: readonly TElement[]) =>
  [
    ...new Set(
      value
        .flatMap((block) => [...NodeApi.nodes(block)])
        .flatMap(([node]) =>
          ElementApi.isElement(node) && VOID_TYPES.has(node.type) ? [node.type] : [],
        ),
    ),
  ].toSorted();

const LINK_TYPES = new Set(["a", "mention"]);
const MEDIA_TYPES = new Set(["img", "video", "file", "media_embed"]);

const counts = (value: readonly TElement[]) => {
  let links = 0;
  let media = 0;

  for (const [node] of value.flatMap((block) => [...NodeApi.nodes(block)])) {
    if (ElementApi.isElement(node)) {
      links += LINK_TYPES.has(node.type) ? 1 : 0;
      media += MEDIA_TYPES.has(node.type) ? 1 : 0;
    }
  }

  return { links, media };
};

for (const { md, name } of CORPUS) {
  describe(name, () => {
    const first = readValue(md);
    const written = writeValue(first);
    const second = readValue(written);

    it("keeps the letters it wrote", () => {
      assert.ok(lettersKept(md, written) >= (KEPT_BELOW_ALL.get(name) ?? 1));
    });

    it("reads back the links and the media it read", () => {
      assert.deepStrictEqual(counts(second), counts(first));
    });

    it("writes its own fixpoint, which reads back as itself", () => {
      assert.strictEqual(writeValue(second), written);
      assert.strictEqual(meaningOf(readValue(writeValue(second))), meaningOf(second));
    });
  });
}

for (const [name, held] of VOIDS_HELD) {
  describe(name, () => {
    it("reads the voids it is written to hold as their nodes, and reads them back", () => {
      const md = CORPUS.find((file) => file.name === name)?.md ?? "";
      const first = readValue(md);
      assert.deepStrictEqual(voidsIn(first), held.toSorted());
      assert.deepStrictEqual(voidsIn(readValue(writeValue(first))), held.toSorted());
    });
  });
}

describe("the corpus", () => {
  it("holds every file it keeps fewer letters of, and every file it names a void for", () => {
    const names = new Set(CORPUS.map(({ name }) => name));
    assert.deepStrictEqual(
      [...KEPT_BELOW_ALL.keys(), ...VOIDS_HELD.keys()].filter((name) => !names.has(name)),
      [],
    );
  });
});
