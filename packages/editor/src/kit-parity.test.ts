import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ElementApi, KEYS, createSlateEditor } from "platejs";
import type { AnyPluginConfig, Descendant, SlateEditor, TElement } from "platejs";
import { MarkdownPlugin, defaultRules } from "@platejs/markdown";
import { z } from "zod";

import { workspaceBlockSchema } from "@repo/contract/workspace/workspace-nodes";

import { PICKER_INPUT_TYPES } from "@repo/editor/headless/combobox-input";
import * as DIALECT_NODE_KEYS from "@repo/editor/headless/dialect-node-keys";
import { FindBarKit } from "@repo/editor/find-bar-kit";
import { BASE_KIT } from "@repo/editor/headless/kits/base-kit";
import { BlockMenuKit } from "@repo/editor/kits/block-menu-kit";
import { CONTENT_KIT, DESKTOP_CHROME_KIT } from "@repo/editor/kits/editor-kit";
import { PROFILE_KITS } from "@repo/editor/kits/profile-kits";
import { RichBlockLockKit } from "@repo/editor/nodes/rich-block-lock";
import { blockOfElement } from "@repo/editor/headless/body/element-block";
import { MD_REMARK_PLUGINS } from "@repo/editor/headless/markdown/md-plugins";
import { MD_RULES } from "@repo/editor/headless/markdown/md-rules";
import { parseMarkdown, serializeNote } from "@repo/editor/headless/codec/markdown-doc";
import { readValue, rewrite } from "@repo/editor/test-support/markdown-meaning.test-utils";

const FIXTURES = path.join(import.meta.dirname, "test-support/fixtures/corpus/");

const VOCABULARY_PLUGIN_KEYS = [
  KEYS.column,
  KEYS.columnGroup,
  KEYS.date,
  KEYS.equation,
  KEYS.file,
  KEYS.inlineEquation,
  KEYS.mediaEmbed,
  KEYS.mention,
  KEYS.toggle,
  KEYS.underline,
  KEYS.video,
  ...Object.values(DIALECT_NODE_KEYS),
];

const walkElements = (nodes: Descendant[], visit: (el: TElement) => void) => {
  for (const node of nodes) {
    if (!ElementApi.isElement(node)) {
      continue;
    }

    visit(node);
    walkElements(node.children, visit);
  }
};

describe("kit parity (Base half)", () => {
  it("BASE_KIT editors share the MarkdownPlugin config by reference", () => {
    const a = createSlateEditor({ plugins: BASE_KIT });
    const b = createSlateEditor({ plugins: BASE_KIT });
    const optionsA = a.getOptions(MarkdownPlugin);
    const optionsB = b.getOptions(MarkdownPlugin);
    assert.strictEqual(optionsA.rules, MD_RULES);
    assert.strictEqual(optionsB.rules, MD_RULES);
    assert.strictEqual(optionsA.remarkPlugins, MD_REMARK_PLUGINS);
    assert.strictEqual(optionsB.remarkPlugins, MD_REMARK_PLUGINS);
  });

  it("serializes the corpus identically across editor instances, each write its own fixpoint", () => {
    const a = createSlateEditor({ plugins: BASE_KIT });
    const b = createSlateEditor({ plugins: BASE_KIT });

    for (const name of readdirSync(FIXTURES).toSorted()) {
      const src = readFileSync(`${FIXTURES}${name}`, "utf-8");
      const parsed = parseMarkdown(src);
      assert.strictEqual(parsed.ok, true, `${name} must parse`);

      if (!parsed.ok) {
        continue;
      }

      const outA = serializeNote(a, parsed.value);
      const outB = serializeNote(b, parsed.value);
      assert.strictEqual(outA, outB, `${name} must serialize deterministically`);
      assert.strictEqual(rewrite(outA), outA, `${name} must write its own fixpoint`);
    }
  });
});

for (const [profile, kit] of Object.entries(PROFILE_KITS)) {
  describe(`kit parity (the ${profile} kit)`, () => {
    const base = createSlateEditor({ plugins: BASE_KIT });
    const live = createSlateEditor({ plugins: kit });

    it("both editors register every vocabulary node plugin", () => {
      for (const key of VOCABULARY_PLUGIN_KEYS) {
        assert.strictEqual(key in base.plugins, true, `BASE_KIT must register ${key}`);
        assert.strictEqual(key in live.plugins, true, `the ${profile} kit must register ${key}`);
      }
    });

    it("is a plugin superset of BASE_KIT, so nothing it opens is lost on save", () => {
      const liveKeys = new Set(Object.keys(live.plugins));
      const missing = Object.keys(base.plugins).filter((key) => !liveKeys.has(key));
      assert.deepStrictEqual(missing, [], `BASE_KIT plugins missing from the ${profile} kit`);
    });

    it("shares the MarkdownPlugin config by reference", () => {
      const options = live.getOptions(MarkdownPlugin);
      assert.strictEqual(options.rules, MD_RULES);
      assert.strictEqual(options.remarkPlugins, MD_REMARK_PLUGINS);
    });

    it("both editors agree on inline/void metadata for every corpus element", () => {
      for (const name of readdirSync(FIXTURES).toSorted()) {
        const parsed = parseMarkdown(readFileSync(`${FIXTURES}${name}`, "utf-8"));
        assert.strictEqual(parsed.ok, true, `${name} must parse`);

        if (!parsed.ok) {
          continue;
        }

        walkElements(parsed.value, (el) => {
          const tag = `${name}: <${el.type}>`;
          assert.strictEqual(
            live.api.isInline(el),
            base.api.isInline(el),
            `${tag} isInline must mirror BASE_KIT`,
          );
          assert.strictEqual(
            live.api.isVoid(el),
            base.api.isVoid(el),
            `${tag} isVoid must mirror BASE_KIT`,
          );
        });
      }
    });

    it("registers the inline voids as inline voids (normalization guard)", () => {
      for (const type of [
        KEYS.date,
        KEYS.mention,
        KEYS.inlineEquation,
        DIALECT_NODE_KEYS.FORMULA_PILL_KEY,
      ]) {
        const el: TElement = { children: [{ text: "" }], type };

        for (const [label, editor] of [
          ["BASE_KIT", base],
          [profile, live],
        ] as const) {
          assert.strictEqual(editor.api.isInline(el), true, `${label}: ${type} must be inline`);
          assert.strictEqual(editor.api.isVoid(el), true, `${label}: ${type} must be void`);
        }
      }
    });

    it("answers every node either editor can hold with a rule that writes no jsx", () => {
      const answered = z.object({ type: z.string() });
      const jsx: string[] = [];
      const plain = new Set(live.getOptions(MarkdownPlugin).plainMarks);

      for (const [key, fallback] of Object.entries(defaultRules)) {
        const rule = MD_RULES[key] ?? fallback;

        if (
          !(key in live.plugins) ||
          plain.has(key) ||
          rule.serialize === undefined ||
          rule.serialize === null
        ) {
          continue;
        }

        const node =
          rule.mark === true ? { [key]: true, text: "x" } : { children: [{ text: "" }], type: key };

        const written = answered.safeParse(rule.serialize(node, { editor: live }));

        if (written.success && written.data.type.startsWith("mdxJsx")) {
          jsx.push(key);
        }
      }

      assert.deepStrictEqual(jsx, []);
    });

    it("serializes the corpus to BASE_KIT's bytes", () => {
      for (const name of readdirSync(FIXTURES).toSorted()) {
        const src = readFileSync(`${FIXTURES}${name}`, "utf-8");
        const parsed = parseMarkdown(src);

        if (!parsed.ok) {
          continue;
        }

        assert.strictEqual(
          serializeNote(live, parsed.value),
          serializeNote(base, parsed.value),
          `${name} must write alike in both kits`,
        );
      }
    });
  });
}

const editorOf: (
  plugins: readonly AnyPluginConfig[],
  value?: readonly TElement[],
) => SlateEditor = (plugins: readonly AnyPluginConfig[], value: readonly TElement[] = []) =>
  createSlateEditor({ nodeId: false, plugins: [...plugins], value: structuredClone([...value]) });

const pluginNode = z.object({
  node: z.object({
    isElement: z.boolean().optional(),
    isInline: z.boolean().optional(),
    isMarkableVoid: z.boolean().optional(),
    isVoid: z.boolean().optional(),
    type: z.string(),
  }),
});

const CORE_KEYS = new Set(Object.keys(createSlateEditor().plugins));

const keysOf = (plugins: readonly AnyPluginConfig[]) =>
  Object.keys(editorOf(plugins).plugins).filter((key) => !CORE_KEYS.has(key));

describe("the kits' chrome", () => {
  const content = keysOf(CONTENT_KIT);
  const desktopChrome = keysOf(DESKTOP_CHROME_KIT);
  const desktop = keysOf(PROFILE_KITS.desktop);
  const touch = keysOf(PROFILE_KITS.touch);

  it("the desktop kit is CONTENT_KIT then DESKTOP_CHROME_KIT, and no plugin sits in both", () => {
    assert.deepStrictEqual(desktop, [...content, ...desktopChrome]);
    assert.deepStrictEqual(
      desktopChrome.filter((key) => content.includes(key)),
      [],
    );
  });

  it("the desktop and touch kits differ by exactly the pointer chrome and the touch chrome", () => {
    const pointerChrome = keysOf([...FindBarKit, ...BlockMenuKit]);

    assert.deepStrictEqual(
      desktop.filter((key) => !touch.includes(key)).toSorted(),
      pointerChrome.toSorted(),
      "desktop-only plugins",
    );
    assert.deepStrictEqual(
      touch.filter((key) => !desktop.includes(key)).toSorted(),
      keysOf(RichBlockLockKit).toSorted(),
      "touch-only plugins",
    );
  });
});

const schemaOf = (plugins: readonly AnyPluginConfig[]) =>
  Object.values(editorOf(plugins).plugins)
    .flatMap((plugin) => {
      const { node } = pluginNode.parse(plugin);

      return node.isElement === true
        ? [
            [
              node.type,
              node.isInline === true ? "inline" : "block",
              node.isVoid === true ? "void" : "",
              node.isMarkableVoid === true ? "markable" : "",
            ].join(" "),
          ]
        : [];
    })
    .toSorted();

const normalized = (plugins: readonly AnyPluginConfig[], value: readonly TElement[]) => {
  const editor = editorOf(plugins, value);
  editor.tf.normalize({ force: true });

  return editor.children;
};

const carrying = (prop: string) =>
  workspaceBlockSchema.options
    .flatMap((option) => (prop in option.shape ? [option.shape.type.value] : []))
    .toSorted();

const targets = (plugins: readonly AnyPluginConfig[], key: string) => {
  const editor = editorOf(plugins);

  return [...(editor.getPlugin({ key }).inject.targetPlugins ?? [])]
    .map((target) => editor.getType(target))
    .toSorted();
};

describe("kit parity (one live document)", () => {
  const corpus = readdirSync(FIXTURES)
    .toSorted()
    .map((name) => ({ name, value: readValue(readFileSync(`${FIXTURES}${name}`, "utf-8")) }));

  const handed: { name: string; value: TElement[] }[] = [
    ...corpus,
    ...corpus.map(({ name, value }) => ({
      name: `${name} as stored`,
      value: value.flatMap((element, index) => {
        const block = blockOfElement({ ...element, id: `b${String(index)}` });

        return block === null ? [] : [block];
      }),
    })),
    { name: "a toggle typed into", value: [{ children: [{ text: "typed" }], type: KEYS.toggle }] },
    {
      name: "a picker open in a line",
      value: PICKER_INPUT_TYPES.map((type) => ({
        children: [{ text: "a" }, { children: [{ text: "q" }], type }, { text: "b" }],
        type: KEYS.p,
      })),
    },
  ];

  for (const [_, kit] of Object.entries({ base: BASE_KIT, ...PROFILE_KITS })) {
    it(`the ${_} kit indents and lists every block the model lets carry it`, () => {
      assert.deepStrictEqual(targets(kit, KEYS.indent), carrying("indent"));
      assert.deepStrictEqual(targets(kit, KEYS.list), carrying("listStyleType"));
    });
  }

  for (const [_, kit] of Object.entries(PROFILE_KITS)) {
    it(`the ${_} kit holds every element as BASE_KIT does`, () => {
      assert.deepStrictEqual(schemaOf(kit), schemaOf(BASE_KIT));
    });
  }

  for (const [_, kit] of Object.entries(PROFILE_KITS)) {
    it(`the ${_} kit normalizes what it is handed as BASE_KIT does`, () => {
      for (const { name, value } of handed) {
        assert.deepStrictEqual(normalized(kit, value), normalized(BASE_KIT, value), name);
      }
    });
  }
});
