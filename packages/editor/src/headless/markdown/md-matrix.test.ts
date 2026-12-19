import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Descendant, TElement, TText } from "platejs";

import { ALERT_VARIANTS, storableBlockSchema } from "@repo/contract/workspace/workspace-nodes";

import { schemaPairs, usedPairs } from "../../test-support/workspace-node-pairs.test-utils.ts";
import {
  meaningOf,
  readValue,
  writeValue,
} from "../../test-support/markdown-meaning.test-utils.ts";
import { parseMarkdown, parseMarkdownSections } from "../codec/markdown-doc.ts";
import { ARTICLE_SECTION_KEY } from "./md-rules.ts";

type Marks = Partial<
  Record<"bold" | "code" | "highlight" | "italic" | "strikethrough" | "underline", true>
>;

type Props = Omit<TElement, "children" | "type">;

const t = (text: string, marks: Marks = {}) => ({ text, ...marks }) satisfies TText;

const el = (type: string, children: Descendant[], props: Props = {}) =>
  ({
    children,
    type,
    ...props,
  }) satisfies TElement;

const p = (...children: Descendant[]) => el("p", children.length > 0 ? children : [t("")]);

const li = (text: string, props: Props) => el("p", [t(text)], props);
const voidEl = (type: string, props: Props) => el(type, [t("")], props);

const code = (lang: string | null, lines: string[]) =>
  el(
    "code_block",
    lines.map((line) => el("code_line", [t(line)])),
    lang === null ? {} : { lang },
  );

const cell = (type: "td" | "th", ...blocks: TElement[]) => el(type, blocks);
const row = (...cells: TElement[]) => el("tr", cells);
const bullet = (indent: number) => ({ indent, listStyleType: "disc" }) satisfies Props;

interface ValueRow {
  readonly node: string;
  readonly value: TElement[];
  readonly expected?: TElement[];
}

interface MarkdownRow {
  readonly node: string;
  readonly md: string;
  readonly expected: TElement[];
}

const HEADINGS = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;

const deepList = (depth: number) =>
  Array.from({ length: depth }, (_, index) => li(`level ${String(index + 1)}`, bullet(index + 1)));

const VALUE_ROWS: ValueRow[] = [
  { node: "p", value: [p(t("Hello world"))] },
  {
    node: "marks bold, italic, code and strikethrough",
    value: [
      p(
        t("a "),
        t("b", { bold: true }),
        t(" "),
        t("i", { italic: true }),
        t(" "),
        t("c", { code: true }),
        t(" "),
        t("s", { strikethrough: true }),
        t(" "),
        t("bi", { bold: true, italic: true }),
      ),
    ],
  },
  {
    node: "mark highlight",
    value: [p(t("a "), t("kept", { highlight: true }), t(" b"))],
  },
  {
    node: "mark highlight over bold",
    value: [
      p(t("h "), t("hb", { bold: true, highlight: true }), t(" ")),
      p(t("x", { highlight: true }), t(" and "), t("y", { highlight: true })),
    ],
  },
  {
    expected: [p(t("a u b"))],
    node: "mark underline",
    value: [p(t("a "), t("u", { underline: true }), t(" b"))],
  },
  ...HEADINGS.map(
    (type) => ({ node: type, value: [el(type, [t(`Heading ${type}`)])] }) satisfies ValueRow,
  ),
  { node: "blockquote", value: [el("blockquote", [p(t("quoted"))])] },
  {
    node: "blockquote of two paragraphs",
    value: [el("blockquote", [p(t("one")), p(t("two"))])],
  },
  ...ALERT_VARIANTS.map(
    (alert) =>
      ({
        node: `alert ${alert}`,
        value: [el("blockquote", [p(t("first line\nsecond line"))], { alert })],
      }) satisfies ValueRow,
  ),
  { node: "alert, empty", value: [el("blockquote", [p()], { alert: "NOTE" })] },
  {
    node: "alert opening with a list",
    value: [el("blockquote", [li("file", bullet(1)), p(t("after"))], { alert: "TIP" })],
  },
  {
    node: "alert whose words open like a marker",
    value: [el("blockquote", [p(t("[!TIP]\ntyped"))], { alert: "NOTE" })],
  },
  { node: "toggle", value: [el("toggle", [p(t("Summary")), p(t("body"))])] },
  {
    node: "toggle opening with a heading",
    value: [el("toggle", [el("h3", [t("Section")]), p(t("body"))])],
  },
  {
    node: "toggle in a toggle",
    value: [el("toggle", [p(t("outer")), el("toggle", [p(t("inner")), p(t("deep"))])])],
  },
  { node: "toggle, empty", value: [el("toggle", [p()])] },
  {
    node: "toggle holding a list",
    value: [el("toggle", [p(t("Summary")), li("file", bullet(1))])],
  },
  {
    node: "column_group, its columns' widths",
    value: [
      el("column_group", [
        el("column", [p(t("left"))], { width: "30%" }),
        el("column", [p(t("right")), p(t("more"))], { width: "70%" }),
      ]),
    ],
  },
  {
    node: "column with no width",
    value: [el("column_group", [el("column", [p(t("a"))]), el("column", [p(t("b"))])])],
  },
  {
    expected: [el("column_group", [el("column", [p(t("alone"))], { width: "50%" })])],
    node: "column outside a group",
    value: [el("column", [p(t("alone"))], { width: "50%" })],
  },
  {
    node: "tab_group, its panels' labels",
    value: [
      el("tab_group", [
        el("tab_panel", [p(t("first"))], { label: "One" }),
        el("tab_panel", [p(t("second"))], { label: "Two words [x] *y*" }),
      ]),
    ],
  },
  {
    node: "tab_panel with an empty label",
    value: [el("tab_group", [el("tab_panel", [p(t("body"))], { label: "" })])],
  },
  { node: "code_block lang", value: [code("ts", ["const a = 1;", "", "  b();"])] },
  { node: "code_block with no lang", value: [code(null, ["plain"])] },
  { node: "code_block mermaid", value: [code("mermaid", ["graph TD", "  A --> B"])] },
  { node: "code_block holding a fence", value: [code("md", ["```js", "x", "```"])] },
  { node: "chart_block", value: [voidEl("chart_block", { value: '{"type":"bar"}' })] },
  { node: "canvas_block", value: [voidEl("canvas_block", { value: "a b\nc d" })] },
  { node: "toc_block", value: [voidEl("toc_block", {}), p(t("after"))] },
  { node: "breadcrumb_block", value: [voidEl("breadcrumb_block", {})] },
  {
    node: "view_block",
    value: [voidEl("view_block", { viewId: "01a28e92-7255-765c-9cc4-47ed08b709bd" })],
  },
  {
    node: "synced_block",
    value: [
      voidEl("synced_block", { blockId: "Ab_9-x", fileId: "01a28e92-3efb-7a9b-b4f8-f3d3ba21ba78" }),
    ],
  },
  { node: "button_block doing nothing", value: [voidEl("button_block", { label: "Press" })] },
  {
    node: "button_block adding blocks",
    value: [
      voidEl("button_block", {
        insertId: "01a28e92-3efb-7a9b-b4f8-f3d3ba21ba78",
        label: "Log a day",
      }),
    ],
  },
  {
    node: "button_block making a note",
    value: [
      voidEl("button_block", {
        folderId: "01a28e92-7255-765c-9cc4-47ed08b709bd",
        fromId: "01a28e92-3efb-7a9b-b4f8-f3d3ba21ba78",
        label: "New task",
      }),
    ],
  },
  { node: "text that reads like a leaf block", value: [p(t("::toc"))] },
  {
    node: "html_block",
    value: [voidEl("html_block", { value: '<div class="x">```</div>\n<!-- c -->' })],
  },
  {
    node: "table, th and td",
    value: [
      el("table", [
        row(cell("th", p(t("Name"))), cell("th", p(t("Value")))),
        row(cell("td", p(t("a"))), cell("td", p(t("1", { bold: true })))),
      ]),
    ],
  },
  {
    node: "table cell of two blocks",
    value: [el("table", [row(cell("th", p(t("h")))), row(cell("td", p(t("x")), p(t("y"))))])],
  },
  {
    node: "table cell, empty",
    value: [
      el("table", [
        row(cell("th", p(t("h"))), cell("th", p(t("i")))),
        row(cell("td", p()), cell("td", p(t("z")))),
      ]),
    ],
  },
  {
    expected: [
      el("table", [
        row(cell("th", p(t("h")))),
        row(
          cell(
            "td",
            p(t("v "), voidEl("inline_equation", { texExpression: "|x| + \\Vert y\\Vert " })),
          ),
        ),
      ]),
    ],
    node: "inline_equation in a table row",
    value: [
      el("table", [
        row(cell("th", p(t("h")))),
        row(
          cell(
            "td",
            p(t("v "), voidEl("inline_equation", { texExpression: "|x| + \\|y\\|" }), t("")),
          ),
        ),
      ]),
    ],
  },
  {
    node: "formulaPill in a table cell",
    value: [
      el("table", [
        row(cell("th", p(t("h")))),
        row(
          cell(
            "td",
            p(t(""), voidEl("formulaPill", { display: "IF(a|b)", source: "IF(a|b)" }), t("")),
          ),
        ),
      ]),
    ],
  },
  { node: "hr", value: [p(t("above")), voidEl("hr", {}), p(t("below"))] },
  { node: "equation", value: [voidEl("equation", { texExpression: "E = mc^2" })] },
  { node: "equation of lines", value: [voidEl("equation", { texExpression: "a \\\\\nb" })] },
  {
    node: "img, its url and caption",
    value: [voidEl("img", { caption: [t("A cat")], url: "https://example.com/cat.png" })],
  },
  {
    node: "img title",
    value: [
      voidEl("img", {
        caption: [t("A cat")],
        title: "Cat title",
        url: "https://example.com/cat.png",
      }),
    ],
  },
  {
    expected: [voidEl("img", { caption: [t("w")], url: "https://example.com/w.png" })],
    node: "img width",
    value: [voidEl("img", { caption: [t("w")], url: "https://example.com/w.png", width: 320 })],
  },
  {
    expected: [voidEl("media_embed", { url: "https://example.com/pic.png" })],
    node: "img on the web with no caption",
    value: [voidEl("img", { url: "https://example.com/pic.png" })],
  },
  { node: "img at a path", value: [voidEl("img", { url: "assets/pic.png" })] },
  { node: "file url", value: [voidEl("file", { url: "https://example.com/doc.pdf" })] },
  {
    expected: [voidEl("file", { url: "https://example.com/doc.pdf" })],
    node: "file name",
    value: [voidEl("file", { name: "Report.pdf", url: "https://example.com/doc.pdf" })],
  },
  {
    node: "video url",
    value: [voidEl("video", { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" })],
  },
  {
    node: "media_embed of a post",
    value: [voidEl("media_embed", { url: "https://x.com/jack/status/20" })],
  },
  {
    node: "media_embed of a page",
    value: [voidEl("media_embed", { url: "https://example.com/some/page" })],
  },
  {
    node: "a",
    value: [
      p(
        t("see "),
        el("a", [t("the "), t("site", { bold: true })], { url: "https://example.com/a?b=c" }),
        t("."),
      ),
    ],
  },
  {
    node: "a whose words are its url",
    value: [
      p(
        t("go "),
        el("a", [t("https://example.com/x")], { url: "https://example.com/x" }),
        t(" now"),
      ),
    ],
  },
  {
    node: "mention",
    value: [p(t("see "), voidEl("mention", { key: "0f9c2b1e-item", value: "My page" }), t(" now"))],
  },
  {
    node: "mention whose key and title need escapes",
    value: [p(voidEl("mention", { key: "a b/c(d)", value: "A [b] *c*" }))],
  },
  { node: "mention of an untitled file", value: [p(voidEl("mention", { key: "abc", value: "" }))] },
  { node: "date", value: [p(t("due "), voidEl("date", { date: "2026-01-02" }), t("."))] },
  {
    node: "date that reminds",
    value: [p(t("call "), voidEl("date", { date: "2026-01-02", remind: "09:30" }), t("."))],
  },
  {
    node: "formulaPill whose source is text, with its name",
    value: [
      p(
        voidEl("formulaPill", {
          display: 'SUM(A1:A3) & "x" & {y} [ok] *b* _c_ `d` | e',
          name: "total",
          source: 'SUM(A1:A3) & "x" & {y} [ok] *b* _c_ `d` | e',
        }),
      ),
    ],
  },
  {
    node: "formulaPill that reads another",
    value: [
      p(
        voidEl("formulaPill", { display: "1,200", name: "rate", source: "1200" }),
        t(" by "),
        voidEl("formulaPill", { display: "14,400", source: "rate*12" }),
      ),
    ],
  },
  {
    node: "inline_equation",
    value: [p(t("area "), voidEl("inline_equation", { texExpression: "\\pi r^2" }), t(" done"))],
  },
  {
    expected: [p(t("a  b"))],
    node: "inline_equation, empty",
    value: [p(t("a "), voidEl("inline_equation", { texExpression: "" }), t(" b"))],
  },
  {
    node: "a line break after an inline node",
    value: [p(voidEl("date", { date: "2026-01-02" }), t("\nnext line"))],
  },
  {
    node: "list of bullets, nested",
    value: [li("a", bullet(1)), li("b", bullet(2)), li("c", bullet(1))],
  },
  {
    node: "list numbered from its start",
    value: [
      li("a", { indent: 1, listStart: 1, listStyleType: "decimal" }),
      li("b", { indent: 1, listStart: 2, listStyleType: "decimal" }),
    ],
  },
  {
    node: "list numbered from 3",
    value: [
      li("a", { indent: 1, listRestartPolite: 3, listStart: 3, listStyleType: "decimal" }),
      li("b", { indent: 1, listStart: 4, listStyleType: "decimal" }),
    ],
  },
  {
    expected: [
      li("a", { indent: 1, listStart: 1, listStyleType: "decimal" }),
      li("b", { indent: 1, listStart: 2, listStyleType: "decimal" }),
    ],
    node: "list restarted",
    value: [
      li("a", { indent: 1, listStart: 1, listStyleType: "decimal" }),
      li("b", { indent: 1, listRestart: 1, listStart: 1, listStyleType: "decimal" }),
    ],
  },
  {
    node: "to-dos, checked and not",
    value: [
      li("done", { checked: true, indent: 1, listStyleType: "todo" }),
      li("open", { checked: false, indent: 1, listStyleType: "todo" }),
    ],
  },
  {
    node: "to-do, empty",
    value: [li("", { checked: false, indent: 1, listStyleType: "todo" })],
  },
  {
    node: "to-dos among bullets",
    value: [
      li("task", { checked: false, indent: 1, listStyleType: "todo" }),
      li("bullet", bullet(1)),
      li("task 2", { checked: true, indent: 1, listStyleType: "todo" }),
    ],
  },
  { node: "list as deep as a file holds", value: deepList(128) },
  ...HEADINGS.map(
    (type) =>
      ({
        expected: [el(type, [t("head")])],
        node: `${type} made a list file`,
        value: [el(type, [t("head")], bullet(1))],
      }) satisfies ValueRow,
  ),
  {
    node: "blocks nested under a list file",
    value: [
      li("a", bullet(1)),
      el("blockquote", [p(t("q"))], { indent: 2 }),
      el("toggle", [p(t("t"))], { indent: 2 }),
      { ...code("js", ["x"]), indent: 2 },
    ],
  },
  {
    expected: [el("blockquote", [p(t("q"))]), el("toggle", [p(t("t"))]), code("js", ["x"])],
    node: "blocks made list files",
    value: [
      el("blockquote", [p(t("q"))], bullet(1)),
      el("toggle", [p(t("t"))], bullet(1)),
      { ...code("js", ["x"]), ...bullet(1) },
    ],
  },
  {
    node: "every block nested under a list file",
    value: [
      li("a", { indent: 1, listStart: 1, listStyleType: "decimal" }),
      { ...voidEl("hr", {}), indent: 2 },
      { ...voidEl("equation", { texExpression: "x" }), indent: 2 },
      { ...voidEl("img", { caption: [t("c")], url: "https://example.com/i.png" }), indent: 2 },
      { ...voidEl("file", { url: "https://example.com/f.pdf" }), indent: 2 },
      { ...voidEl("video", { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }), indent: 2 },
      { ...voidEl("media_embed", { url: "https://example.com/page" }), indent: 2 },
      { ...voidEl("chart_block", { value: "{}" }), indent: 2 },
      { ...voidEl("canvas_block", { value: "." }), indent: 2 },
      { ...voidEl("html_block", { value: "<b>x</b>" }), indent: 2 },
      { ...voidEl("toc_block", {}), indent: 2 },
      { ...voidEl("breadcrumb_block", {}), indent: 2 },
      { ...voidEl("view_block", { viewId: "01a28e92-7255-765c-9cc4-47ed08b709bd" }), indent: 2 },
      {
        ...voidEl("synced_block", {
          blockId: "b1",
          fileId: "01a28e92-3efb-7a9b-b4f8-f3d3ba21ba78",
        }),
        indent: 2,
      },
      { ...voidEl("button_block", { label: "Go" }), indent: 2 },
      el("column_group", [el("column", [p(t("c1"))]), el("column", [p(t("c2"))])], { indent: 2 }),
      el("tab_group", [el("tab_panel", [p(t("tp"))], { label: "L" })], { indent: 2 }),
      el("h2", [t("nested heading")], { indent: 2 }),
      el("table", [row(cell("th", p(t("h")))), row(cell("td", p(t("d"))))], { indent: 2 }),
      el("p", [t("continuation paragraph")], { indent: 2 }),
      li("b", { indent: 1, listStart: 2, listStyleType: "decimal" }),
      li("b.1", bullet(2)),
      { ...code("sh", ["npm i"]), indent: 3 },
    ],
  },
  {
    node: "list lines after a block nested deeper, in a quote",
    value: [
      el("blockquote", [
        li("a", bullet(1)),
        li("b", bullet(2)),
        el("p", [t("under b")], { indent: 3 }),
        li("c", bullet(2)),
        li("c.1", { indent: 3, listStart: 1, listStyleType: "decimal" }),
        li("d", bullet(1)),
      ]),
    ],
  },
];

const MARKDOWN_ROWS: MarkdownRow[] = [
  {
    expected: [el("toggle", [p(t("Summary "), t("here", { italic: true })), p(t("body"))])],
    md: ":::toggle[Summary *here*]\nbody\n:::",
    node: "toggle with a label",
  },
  {
    expected: [el("column_group", [el("column", [p(t("x"))], { width: "40%" })])],
    md: ':::column{width="40%"}\nx\n:::',
    node: "column outside a group",
  },
  {
    expected: [el("tab_group", [el("tab_panel", [p(t("alone"))], { label: "One" })])],
    md: ":::tab[One]\nalone\n:::",
    node: "tab outside a group",
  },
  {
    expected: [
      el("tab_group", [
        el("tab_panel", [p(t("before"))], { label: "" }),
        el("tab_panel", [p(t("inside")), p(t("after"))], { label: "Two" }),
      ]),
    ],
    md: "::::tabs\nbefore\n:::tab[Two]\ninside\n:::\nafter\n::::",
    node: "tabs keep paragraphs on both sides of a panel",
  },
  {
    expected: [el("column_group", [el("column", [p(t("stray"))]), el("column", [p(t("x"))])])],
    md: "::::columns\nstray\n:::column\nx\n:::\n::::",
    node: "columns holding a stray paragraph",
  },
  {
    expected: [el("column_group", [el("column", [p(t("x"))])])],
    md: '::::columns\n:::column{width="12px"}\nx\n:::\n::::',
    node: "column whose width is no share",
  },
  {
    expected: [el("table", [row(cell("th", p(t("h")))), row(cell("td", p(t("x"))))])],
    md: "| h |\n| :-: |\n| x |",
    node: "table aligned",
  },
  {
    expected: [p(el("a", [t("t")], { url: "https://example.com" }))],
    md: '[t](https://example.com "Title")',
    node: "a with a title",
  },
  {
    expected: [voidEl("equation", { texExpression: "E = mc^2" })],
    md: "$$ E = mc^2\n$$",
    node: "equation led on its fence line",
  },
  {
    expected: [p(t("Text[^1] here.")), p(t("[^1]: The note "), t("x", { italic: true }), t("."))],
    md: "Text[^1] here.\n\n[^1]: The note *x*.",
    node: "footnote",
  },
  {
    expected: [code("yaml", ["title: x", "tags: [a]"]), p(t("body"))],
    md: "---\ntitle: x\ntags: [a]\n---\n\nbody",
    node: "a `---` fence opening a paste",
  },
  {
    expected: [voidEl("img", { caption: [t("A cat")], url: "https://example.com/cat.png" })],
    md: "![A cat](https://example.com/cat.png)",
    node: "image alone on its line",
  },
  {
    expected: [
      p(t("see ")),
      voidEl("img", { caption: [t("a")], url: "https://example.com/a.png" }),
      p(t(" here")),
    ],
    md: "see ![a](https://example.com/a.png) here",
    node: "image inside a line",
  },
  {
    expected: [voidEl("video", { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" })],
    md: "![](https://www.youtube.com/watch?v=dQw4w9WgXcQ)",
    node: "video embed",
  },
  {
    expected: [li("", bullet(1)), { ...code("js", ["code()"]), indent: 2 }, li("next", bullet(1))],
    md: "- ```js\n  code()\n  ```\n- next",
    node: "list file opened by a fence",
  },
  {
    expected: [el("p", [t("<div>x</div>")], bullet(1)), li("next", bullet(1))],
    md: "- <div>x</div>\n- next",
    node: "list file opened by html",
  },
  {
    expected: [
      li("", bullet(1)),
      el(
        "table",
        [
          row(cell("th", p(t("a"))), cell("th", p(t("b")))),
          row(cell("td", p(t("1"))), cell("td", p(t("2")))),
        ],
        { indent: 2 },
      ),
      li("next", bullet(1)),
    ],
    md: "- | a | b |\n  | - | - |\n  | 1 | 2 |\n- next",
    node: "list file opened by a table",
  },
  {
    expected: [li("Title", bullet(1)), li("next", bullet(1))],
    md: "- # Title\n- next",
    node: "list file opened by a heading",
  },
  {
    expected: [
      li("Lay out.", { indent: 1, listStart: 1, listStyleType: "decimal" }),
      el("p", [t("Seeing it all.")], { indent: 2 }),
      li("Sleeping bag", bullet(2)),
      li("Clothes", bullet(2)),
      li("shirt", bullet(3)),
      li("Check off.", { indent: 1, listStart: 2, listStyleType: "decimal" }),
      li("Weigh.", { indent: 1, listStart: 3, listStyleType: "decimal" }),
    ],
    md: "1. Lay out.\n\n   Seeing it all.\n\n   - Sleeping bag\n   - Clothes\n     - shirt\n2. Check off.\n3. Weigh.\n",
    node: "list after a list file's continuation paragraph",
  },
  {
    expected: [
      li("", { checked: false, indent: 1, listStyleType: "todo" }),
      li("", { checked: true, indent: 1, listStyleType: "todo" }),
    ],
    md: "- [ ]\n- [x]",
    node: "to-dos, empty",
  },
  {
    expected: [
      li("a", { indent: 1, listRestartPolite: 3, listStart: 3, listStyleType: "decimal" }),
      li("b", { indent: 1, listStart: 4, listStyleType: "decimal" }),
    ],
    md: "3. a\n4. b",
    node: "list numbered from 3",
  },
  {
    expected: [
      li("a", { checked: false, indent: 1, listStyleType: "todo" }),
      li("b", bullet(1)),
      li("c", { checked: true, indent: 1, listStyleType: "todo" }),
    ],
    md: "- [ ] a\n- b\n- [x] c",
    node: "to-dos among bullets",
  },
  {
    expected: Array.from({ length: 128 }, (_, index) => li("x", bullet(index + 1))),
    md: Array.from({ length: 128 }, (_, index) => `${"  ".repeat(index)}- x`).join("\n"),
    node: "list as deep as a file holds",
  },
  {
    expected: [
      el("table", [row(cell("th", p(t("a")))), row(cell("td", p(t("x")), p(t("y")), p(t("z"))))]),
    ],
    md: "| a |\n| - |\n| x<br/>y<br>z |",
    node: "table cell cut at its breaks",
  },
  {
    expected: [
      el("table", [
        row(cell("th", p(t("a")))),
        row(cell("td", p(voidEl("inline_equation", { texExpression: "x|y" })))),
      ]),
    ],
    md: "| a |\n| - |\n| $$x\\|y$$ |",
    node: "inline math holding a pipe in a row",
  },
  {
    expected: [el("blockquote", [p(t("one\ntwo"))], { alert: "TIP" })],
    md: "> [!TIP]\n> one\\\n> two",
    node: "alert holding a hard break",
  },
  {
    expected: [p(t(":::unknown")), p(t("body")), p(t(":::"))],
    md: ":::unknown\nbody\n:::",
    node: "container no block is",
  },
  { expected: [p(t("::nothing"))], md: "::nothing", node: "leaf no block is" },
  {
    expected: [p(t('call :date[2026-01-02]{remind="9am"}'))],
    md: 'call :date[2026-01-02]{remind="9am"}',
    node: "date reminding at no time",
  },
  {
    expected: [p(t('call :date[2026-01-02]{at="09:00"}'))],
    md: 'call :date[2026-01-02]{at="09:00"}',
    node: "date with an attribute it lacks",
  },
  { expected: [p(t('::toc{x="1"}'))], md: '::toc{x="1"}', node: "leaf block with attributes" },
  { expected: [p(t('::view{id="x"}'))], md: '::view{id="x"}', node: "view naming no view" },
  { expected: [p(t("::view"))], md: "::view", node: "view naming nothing" },
  {
    expected: [p(t('::synced{block="a b" file="01a28e92-3efb-7a9b-b4f8-f3d3ba21ba78"}'))],
    md: '::synced{block="a b" file="01a28e92-3efb-7a9b-b4f8-f3d3ba21ba78"}',
    node: "synced naming a block id with a space",
  },
  {
    expected: [p(t('::synced{block="b1"}'))],
    md: '::synced{block="b1"}',
    node: "synced naming no file",
  },
  { expected: [p(t("::button"))], md: "::button", node: "button with no label" },
  {
    expected: [
      p(
        t(
          '::button{label="Go" insert="01a28e92-3efb-7a9b-b4f8-f3d3ba21ba78" folder="01a28e92-7255-765c-9cc4-47ed08b709bd"}',
        ),
      ),
    ],
    md: '::button{label="Go" insert="01a28e92-3efb-7a9b-b4f8-f3d3ba21ba78" folder="01a28e92-7255-765c-9cc4-47ed08b709bd"}',
    node: "button both adding blocks and making a note",
  },
  {
    expected: [p(t('::button{label="Go" from="01a28e92-3efb-7a9b-b4f8-f3d3ba21ba78"}'))],
    md: '::button{label="Go" from="01a28e92-3efb-7a9b-b4f8-f3d3ba21ba78"}',
    node: "button with a template and no folder",
  },
];

const unstorable = (value: readonly TElement[]) =>
  value.flatMap((block, index) => {
    const parsed = storableBlockSchema.safeParse({ ...block, id: `b${String(index)}` });

    return parsed.success
      ? []
      : [`${block.type}: ${parsed.error.issues.map((issue) => issue.message).join("; ")}`];
  });

describe("a value written and read back", () => {
  for (const { expected, node, value } of VALUE_ROWS) {
    it(`keeps ${node}`, () => {
      const written = writeValue(value);
      const read = readValue(written);
      assert.strictEqual(meaningOf(read), meaningOf(expected ?? value));
      assert.deepStrictEqual(unstorable(read), []);
      assert.strictEqual(writeValue(read), written);
    });
  }
});

describe("markdown read, then written and read again", () => {
  for (const { expected, md, node } of MARKDOWN_ROWS) {
    it(`reads ${node}`, () => {
      const read = readValue(md);
      assert.strictEqual(meaningOf(read), meaningOf(expected));
      assert.deepStrictEqual(unstorable(read), []);
      assert.strictEqual(meaningOf(readValue(writeValue(read))), meaningOf(expected));
    });
  }

  it("refuses a list one level deeper than a file holds", () => {
    const md = Array.from({ length: 129 }, (_, index) => `${"  ".repeat(index)}- x`).join("\n");
    assert.deepStrictEqual(parseMarkdown(md), { ok: false, reason: { kind: "too-deep" } });
  });
});

describe("a file's page", () => {
  it("writes its section around containers of its own and reads back as the page", () => {
    const page = [
      p(t("read page")),
      el("toggle", [p(t("Summary")), el("toggle", [p(t("nested"))])]),
      el("tab_group", [el("tab_panel", [p(t("x"))], { label: "T" })]),
    ];

    const read = parseMarkdownSections(
      writeValue([p(t("my note")), el(ARTICLE_SECTION_KEY, page)]),
    );

    if (!read.ok) {
      throw new Error(read.reason.kind);
    }

    assert.strictEqual(meaningOf(read.sections.note), meaningOf([p(t("my note"))]));
    assert.strictEqual(meaningOf(read.sections.article ?? []), meaningOf(page));
  });
});

const LIST_LINE_ONLY =
  "only a paragraph is a list file's line: another block keeps its indent, never a box or a number";

const NOT_IN_MATRIX = new Map([
  ...["h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "toggle", "code_block"].flatMap((type) =>
    ["checked", "listRestart", "listRestartPolite", "listStart"].map(
      (prop) => [`${type}.${prop}`, LIST_LINE_ONLY] satisfies [string, string],
    ),
  ),
  ["img.sha", "the codec writes a kept file's sha as its path, and reads the path back"],
  ["file.sha", "the codec writes a kept file's sha as its path, and reads the path back"],
  ["video.sha", "the codec writes a kept file's sha as its path, and reads the path back"],
]);

describe("the matrix", () => {
  it("holds every node, mark and prop the workspace persists, or says why not", () => {
    const used = new Set<string>();

    for (const { value } of VALUE_ROWS) {
      usedPairs(value, used);
    }

    for (const { expected } of MARKDOWN_ROWS) {
      usedPairs(expected, used);
    }

    assert.deepStrictEqual(
      schemaPairs().filter((pair) => !used.has(pair) && !NOT_IN_MATRIX.has(pair)),
      [],
    );
  });

  it("excuses only pairs the node set names", () => {
    const pairs = new Set(schemaPairs());
    assert.deepStrictEqual(
      [...NOT_IN_MATRIX.keys()].filter((pair) => !pairs.has(pair)),
      [],
    );
  });
});
