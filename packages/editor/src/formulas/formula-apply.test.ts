import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createPlateEditor } from "platejs/react";

import {
  nameReadElsewhere,
  namesBefore,
  submitFormulaEntry,
} from "@repo/editor/formulas/formula-apply";
import { parseMarkdown, serializeNote } from "@repo/editor/headless/codec/markdown-doc";
import { pillEntries } from "@repo/editor/headless/formulas/pill-nodes";
import { stringProp } from "@repo/editor/headless/node-props";
import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";

const NOTE = [
  'price :formula[5]{name="price" source="5"}',
  "",
  'qty :formula[3]{name="qty" source="3"}',
  "",
  'total :formula[15]{name="total" source="price*qty"} and :formula[10]{source="price+price"}',
  "",
].join("\n");

const TWICE = [
  'first :formula[2]{name="rate" source="2"}',
  "",
  'again :formula[3]{name="rate" source="3"} and :formula[4]{source="4"}',
  "",
].join("\n");

const noteOf = (markdown: string) => {
  const parsed = parseMarkdown(markdown);
  assert.ok(parsed.ok);
  const editor = createPlateEditor({ plugins: EDITOR_KIT, value: parsed.value });

  const pill = (display: string) => {
    const found = pillEntries(editor.children).find(
      ({ node }) => stringProp(node, "display") === display,
    );

    assert.ok(found !== undefined, `no pill shows ${display}`);

    return found.node;
  };

  return {
    editor,
    lines: () => serializeNote(editor).trimEnd().split("\n\n"),
    pill,
  };
};

describe("a pill's entry, applied", () => {
  it("settles every pill that reads the one it changed", () => {
    const { editor, lines, pill } = noteOf(NOTE);
    submitFormulaEntry(editor, pill("5"), "price=6");
    assert.deepStrictEqual(lines(), [
      'price :formula[6]{name="price" source="6"}',
      'qty :formula[3]{name="qty" source="3"}',
      'total :formula[18]{name="total" source="price*qty"} and :formula[12]{source="price+price"}',
    ]);
  });

  it("spells a pill's new name into every source that read its old one", () => {
    const { editor, lines, pill } = noteOf(NOTE);
    submitFormulaEntry(editor, pill("5"), "cost=5");
    assert.deepStrictEqual(lines(), [
      'price :formula[5]{name="cost" source="5"}',
      'qty :formula[3]{name="qty" source="3"}',
      'total :formula[15]{name="total" source="cost*qty"} and :formula[10]{source="cost+cost"}',
    ]);
  });

  it("leaves the pill as it was, and says so, for an entry that names a pill the note lacks", () => {
    const { editor, lines, pill } = noteOf(NOTE);
    assert.strictEqual(submitFormulaEntry(editor, pill("10"), "price+tax"), false);
    assert.match(lines().at(-1) ?? "", /:formula\[10\]\{source="price\+price"\}/u);
  });

  it("says an entry it read was applied, and that prose was not", () => {
    const { editor, lines, pill } = noteOf(NOTE);
    const before = lines();
    assert.strictEqual(submitFormulaEntry(editor, pill("10"), "twice the price"), false);
    assert.deepStrictEqual(lines(), before);

    assert.strictEqual(submitFormulaEntry(editor, pill("10"), "price*2"), true);
    assert.match(lines().at(-1) ?? "", /:formula\[10\]\{source="price\*2"\}/u);
  });
});

describe("a name two pills hold", () => {
  for (const [holder, display, told] of [
    ["the later holder's", "3", true],
    ["the first holder's", "2", false],
  ] as const) {
    it(`is told in ${holder} entry`, () => {
      const { editor, pill } = noteOf(TWICE);
      const heldBefore = namesBefore(editor, pill(display));
      assert.strictEqual(nameReadElsewhere(heldBefore, "rate=1") !== null, told);
    });
  }

  it("is told as it is typed into a later pill's entry, and stays allowed", () => {
    const { editor, lines, pill } = noteOf(TWICE);
    const element = pill("4");
    const heldBefore = namesBefore(editor, element);
    assert.strictEqual(nameReadElsewhere(heldBefore, "4"), null);
    assert.strictEqual(nameReadElsewhere(heldBefore, "rate=4"), "rate");

    submitFormulaEntry(editor, element, "rate=4");
    assert.strictEqual(
      lines().at(-1),
      'again :formula[3]{name="rate" source="3"} and :formula[4]{name="rate" source="4"}',
    );
  });
});
