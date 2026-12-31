import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { topicNote } from "./topic-page.ts";

const about = {
  paths: ["Garden/Soil.md", "Odd #1.md", "Worms.md"],
  topic: "Soil",
  written: "2026-01-02",
};

const page = (...sentences: { notes: number[]; text: string }[]) => ({
  introduction: { sentences },
  sections: [],
});

const bodyOf = (note: string | null) => note?.split("---\n\n")[1];

const told = (text: string) =>
  bodyOf(topicNote(page({ notes: [1], text }), about))?.split("[^1]")[0];

describe("a topic page's note", () => {
  it("numbers the notes its sentences rest on as they come, and links them once each", () => {
    const note = topicNote(
      {
        introduction: { sentences: [{ notes: [3], text: "Worms dig." }] },
        sections: [
          {
            heading: "Water",
            paragraphs: [
              {
                sentences: [
                  { notes: [1, 3, 3], text: "Soil holds it." },
                  { notes: [2], text: "Not always." },
                ],
              },
            ],
          },
        ],
      },
      about,
    );

    assert.strictEqual(
      note,
      `---
topic: Soil
written: 2026-01-02
---

Worms dig.[^1]

## Water

Soil holds it.[^2][^1] Not always.[^3]

[^1]: [[Worms|Worms]]
[^2]: [[Garden/Soil|Soil]]
[^3]: Odd \\#1
`,
    );
  });

  it("leaves out a sentence that rests on no note, and a section left empty", () => {
    const uncited = { notes: [9], text: "Everybody knows." };

    assert.strictEqual(
      bodyOf(
        topicNote(
          {
            introduction: { sentences: [uncited, { notes: [1], text: "Dig." }] },
            sections: [{ heading: "More", paragraphs: [{ sentences: [uncited] }] }],
          },
          about,
        ),
      ),
      "Dig.[^1]\n\n[^1]: [[Garden/Soil|Soil]]\n",
    );
    assert.strictEqual(topicNote(page(uncited), about), null);
  });

  it("holds nothing that Obsidian loads, links, runs or reads as its own marks", () => {
    assert.strictEqual(told("![](https://a.b/c)"), String.raw`!\[\](https\:\/\/a.b/c)`);
    assert.strictEqual(told("![[Secret]]"), String.raw`!\[\[Secret\]\]`);
    assert.strictEqual(told("<img src=x>"), String.raw`\<img src=x\>`);
    assert.strictEqual(told("`$= dv.x`"), String.raw`\`\$= dv.x\``);
    assert.strictEqual(told("```js\nrun()\n```"), String.raw`\`\`\`js run() \`\`\``);
    assert.strictEqual(told("%%a%% #tag ==b=="), String.raw`\%\%a\%\% \#tag \=\=b\=\=`);
    assert.strictEqual(told("1. One"), String.raw`1\. One`);
    assert.strictEqual(told("- One"), String.raw`\- One`);
  });
});
