import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { passagesOf } from "./passages.ts";

const words = (count: number) => Array.from({ length: count }, (_, at) => `word${String(at)}`);

describe("a note's passages", () => {
  it("keeps a short note whole, without its properties", () => {
    assert.deepStrictEqual(passagesOf("---\ntags: [a]\n---\n# Soil\n\nIt holds water.\n"), [
      "# Soil\n\nIt holds water.",
    ]);
  });

  it("gives a note with no words one empty passage, for its name", () => {
    assert.deepStrictEqual(passagesOf(""), [""]);
    assert.deepStrictEqual(passagesOf("---\ntags: []\n---\n"), [""]);
  });

  it("starts a passage at a heading, once there is enough before it", () => {
    const long = words(100).join(" ");

    assert.deepStrictEqual(passagesOf(`# One\n${long}\n## Two\nshort\n## Three\nshort`), [
      `# One\n${long}`,
      "## Two\nshort\n\n## Three\nshort",
    ]);
  });

  it("keeps a fenced block whole, with the headings and gaps in it", () => {
    const code = "```sh\n# not a heading\n\nls\n```";
    assert.deepStrictEqual(passagesOf(`Run\n\n${code}`), [`Run\n\n${code}`]);
  });

  it("cuts what is too long between words, and loses none", () => {
    const text = words(2000).join(" ");
    const passages = passagesOf(text);

    assert.ok(passages.every(({ length }) => length <= 2000));
    assert.strictEqual(passages.join(" "), text);
  });

  it("never cuts a character in half", () => {
    const passages = passagesOf(`a${"🌱".repeat(3000)}`);
    assert.ok(passages.every((passage) => passage.isWellFormed()));
    assert.strictEqual(passages.join(""), `a${"🌱".repeat(3000)}`);
  });
});
