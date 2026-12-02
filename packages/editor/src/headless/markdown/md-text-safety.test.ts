import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NodeApi } from "platejs";
import type { TElement } from "platejs";

import {
  meaningOf,
  readValue,
  rewrite,
  writeValue,
} from "../../test-support/markdown-meaning.test-utils.ts";

const paragraph = (text: string) => [{ children: [{ text }], type: "p" }] satisfies TElement[];

const TYPED = [
  ":date[x]",
  ":date[2026-01-02]",
  "due:date[2026-01-02]",
  ':formula[1]{source="=1"}',
  ':formula{source="=1"}',
  "x :date{a=b} y",
  "a:b",
  "10:30",
  "mailto:x@y.z",
  "%%c%%",
  "==hl==",
  "{{x}}",
  "#tag",
  "@word",
  "@2026-01-02",
  "^block-ref",
  "[[Title]]",
  ":::unknown",
  ":::toggle",
  "::::columns",
  ":unknown[x]",
  "::leaf",
  ":smile:",
  "[Title](mention:abc)",
  "$$x$$",
  "$5 and $6",
  "- [ ] not a task",
  "> [!NOTE] typed",
  "<b>x</b>",
  "1. not a list",
  "| a | b |",
  "*star* _under_",
  "back\\slash",
  "[^1] and [^1]: x",
  "&amp; &#x7C;",
];

const TYPED_URLS = ["https://x.y", "see https://x.y/a:b now", "![x](https://y.z/a.png)"];

const PASTED = [
  "see [[Title]] and [[Other|alias]]",
  ":unknown[x]{a=b}",
  ":date[not a date]",
  ":date[2026-01-02]{x=1}",
  ":formula[no source]",
  ':formula[]{source=""}',
  ':formula[4]{meta="id=a" source="2+2"}',
  ':formula[4]{name="my total" source="2+2"}',
  "::leaf[x]{y=z}",
  ":smile: :+1:",
  "10:30 a:b",
  "@word @2026-01-02 #tag {{x}} %%c%% ==hl== ^ref",
];

describe("text a person types", () => {
  for (const text of TYPED) {
    it(`keeps ${JSON.stringify(text)} the text it is through a write and a read`, () => {
      const written = writeValue(paragraph(text));
      assert.strictEqual(meaningOf(readValue(written)), meaningOf(paragraph(text)));
      assert.strictEqual(rewrite(written), written);
    });
  }

  for (const text of TYPED_URLS) {
    it(`keeps the words of ${JSON.stringify(text)}, its url read back as a link`, () => {
      const back = readValue(writeValue(paragraph(text)));
      assert.strictEqual(back.map((block) => NodeApi.string(block)).join(""), text);
      assert.ok(JSON.stringify(back).includes('"type":"a"'));
    });
  }

  it("escapes a `:` inside a line only before a construct the dialect reads", () => {
    for (const text of TYPED.filter((typed) => !typed.startsWith("::"))) {
      assert.doesNotMatch(writeValue(paragraph(text)), /\\:(?!(?:date|formula)\\?[[{])/u, text);
    }
  });
});

describe("markdown a person pastes", () => {
  for (const md of PASTED) {
    it(`reads ${JSON.stringify(md)} as the text it is`, () => {
      assert.strictEqual(meaningOf(readValue(md)), meaningOf(paragraph(md)));
    });
  }
});

const pill = (type: string, props: Record<string, string>) =>
  ({
    children: [{ text: "" }],
    type,
    ...props,
  }) satisfies TElement;

const LABELS = [
  "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~",
  "*a* _b_ `c` ~~d~~ ~e~ $$f$$ [g](h) ![i](j) <k> <https://l.m> &amp; :n[o] p|q \\*r",
];

describe("a label", () => {
  it("writes a date, a number and a plain tab label as they read", () => {
    const written = writeValue([
      { children: [pill("date", { date: "2026-08-22" }), { text: " " }], type: "p" },
      {
        children: [pill("formulaPill", { display: "1,000.50", source: "1000.5" }), { text: "" }],
        type: "p",
      },
      {
        children: [
          {
            children: [{ children: [{ text: "x" }], type: "p" }],
            label: "Q3 - plan (draft)",
            type: "tab_panel",
          },
        ],
        type: "tab_group",
      },
    ]);

    assert.ok(written.includes(":date[2026-08-22]"));
    assert.ok(written.includes(":formula[1,000.50]"));
    assert.ok(written.includes(":tab[Q3 - plan (draft)]"));
  });

  for (const label of LABELS) {
    it(`keeps ${JSON.stringify(label)} in a pill's display and a tab's label`, () => {
      const value: TElement[] = [
        {
          children: [
            { text: "" },
            pill("formulaPill", { display: label, source: label }),
            { text: "" },
          ],
          type: "p",
        },
        {
          children: [
            {
              children: [{ children: [{ text: "x" }], type: "p" }],
              label,
              type: "tab_panel",
            },
          ],
          type: "tab_group",
        },
      ];

      const written = writeValue(value);
      assert.strictEqual(meaningOf(readValue(written)), meaningOf(value));
      assert.strictEqual(rewrite(written), written);
    });
  }
});
