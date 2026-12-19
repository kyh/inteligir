import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { FileKind } from "@repo/contract/items/item-kind";
import { deriveBody, titleKey } from "@repo/contract/workspace/derive-item";
import type { BodyBlock } from "@repo/contract/workspace/derive-item";

import { generateDoc } from "../../test-support/markdown-doc-generator.test-utils.ts";
import { editItemView } from "../body/item-edit.ts";
import type { EditOutcome, ViewEdit } from "../body/item-edit.ts";
import { itemView } from "./item-view.ts";
import { workspaceLinks } from "./workspace-links.ts";
import type { WorkspaceLookup } from "./workspace-links.ts";
import { readInOneRound } from "./one-round-lookup.ts";
import type { LookupAnswers, LookupAsks } from "./one-round-lookup.ts";
import { readBody } from "./read-body.ts";
import type { BodyRead } from "./read-body.ts";

const FIXTURES = fileURLToPath(new URL("../../test-support/fixtures/", import.meta.url));

interface Input {
  readonly name: string;
  readonly md: string;
}

const filesIn = (dir: string) =>
  readdirSync(`${FIXTURES}${dir}`)
    .toSorted()
    .map((file) => ({ md: readFileSync(`${FIXTURES}${dir}/${file}`, "utf-8"), name: file }));

const INPUTS: readonly Input[] = [
  ...filesIn("corpus"),
  ...filesIn("frontmatter"),
  ...filesIn("links"),
  { md: "[[Café]] and [[Café]] and [[CAFÉ]] name one key\n", name: "nfc-nfd" },
  ...[1, 2, 3, 4, 5, 6].map((seed) => ({
    md: generateDoc(seed),
    name: `generated ${String(seed)}`,
  })),
];

interface Holder {
  readonly itemId: string;
  readonly title: string;
}

interface Workspace {
  readonly name: string;
  readonly holders: (key: string) => readonly Holder[];
  readonly title: (itemId: string) => string | null;
  readonly kind: (sha: string) => FileKind | null;
}

const hex = (text: string) => createHash("sha256").update(text).digest("hex");

const roll = (seed: string, text: string) =>
  Number.parseInt(hex(`${seed}\0${text}`).slice(0, 8), 16) / 0x1_00_00_00_00;

const KINDS: readonly FileKind[] = ["image", "pdf", "video", "audio", "file"];

const kindOf = (seed: string, sha: string) =>
  (KINDS[Number.parseInt(hex(`${seed}k${sha}`).slice(0, 2), 16) % KINDS.length] ??
    "image") satisfies FileKind;

const workspaceOf = (seed: string | null) => {
  const filed = new Map<string, string>();

  const file = (holders: Holder[]) => {
    for (const { itemId, title } of holders) {
      filed.set(itemId, title);
    }

    return holders;
  };

  const at = seed ?? "all";

  return {
    holders: (key) => {
      if (key === "") {
        return [];
      }

      const base = hex(`${at}${key}`).slice(0, 12);
      const chance = seed === null ? 0.5 : roll(seed, `t${key}`);

      if (chance < 0.25) {
        return [];
      }

      if (chance < 0.65) {
        return file([{ itemId: `item-${base}`, title: `Card of ${key}` }]);
      }

      if (chance < 0.8) {
        return file([
          { itemId: `item-${base}-a`, title: `A ${key}` },
          { itemId: `item-${base}-b`, title: `B ${key}` },
        ]);
      }

      return file([{ itemId: `alias-${base}`, title: `Aliased as ${key}` }]);
    },
    kind: (sha) => (seed === null || roll(seed, `s${sha}`) < 0.75 ? kindOf(at, sha) : null),
    name: seed === null ? "everything" : `mixed ${seed}`,
    title: (itemId) =>
      filed.get(itemId) ??
      (seed === null || roll(seed, `i${itemId}`) < 0.7 ? `Live ${itemId}` : null),
  } satisfies Workspace;
};

const WORKSPACES: readonly Workspace[] = [null, "1", "2", "3", "4"].map(workspaceOf);

const atOnce = (workspace: Workspace) =>
  ({
    fileKind: (sha) => workspace.kind(sha),
    itemByTitle: (title) => {
      const holders = workspace.holders(titleKey(title));

      return holders.length === 1 ? (holders[0]?.itemId ?? null) : null;
    },
    title: (itemId) => workspace.title(itemId),
  }) satisfies WorkspaceLookup;

const answerOf = (workspace: Workspace) => async (asks: LookupAsks) => {
  const titled = [...asks.titleKeys].map((key) => {
    const holders = workspace.holders(key);

    return [key, holders.length === 1 ? (holders[0] ?? null) : null] satisfies [
      string,
      Holder | null,
    ];
  });

  return {
    fileKinds: new Map([...asks.shas].map((sha) => [sha, workspace.kind(sha)])),
    titled: new Map(titled),
    titles: new Map([...asks.itemIds].map((itemId) => [itemId, workspace.title(itemId)])),
  } satisfies LookupAnswers;
};

const counter = (prefix: string) => {
  let made = 0;

  return (() => {
    made += 1;

    return `${prefix}${String(made)}`;
  }) satisfies () => string;
};

const bodyOf = (md: string) => (lookup: WorkspaceLookup) => {
  const links = workspaceLinks(lookup);

  return readBody(md, { links, newBlockId: counter("b"), wiki: links.wiki });
};

const NAMING: readonly Input[] = INPUTS.filter(({ md }) => {
  let asked = false;

  const ask = () => {
    asked = true;

    return null;
  };

  bodyOf(md)({ fileKind: ask, itemByTitle: ask, title: ask });

  return asked;
});

const EVEN_NAMING = NAMING.filter((_input, index) => index % 2 === 0);

const asksIn = (asks: LookupAsks) => asks.titleKeys.size + asks.itemIds.size + asks.shas.size;

const offBy = async (
  read: (lookup: WorkspaceLookup) => BodyRead | EditOutcome,
  workspace: Workspace,
  known?: LookupAnswers,
) => {
  const expected = read(atOnce(workspace));
  const { unanswered, value } = await readInOneRound(read, answerOf(workspace), known);

  if (asksIn(unanswered) > 0) {
    return `asked past the round: ${JSON.stringify([
      ...unanswered.titleKeys,
      ...unanswered.itemIds,
      ...unanswered.shas,
    ])}`;
  }

  return isDeepStrictEqual(value, expected) ? null : "read otherwise";
};

const beforeRenames = (workspace: Workspace) =>
  ({
    ...atOnce(workspace),
    title: (itemId) => {
      const title = workspace.title(itemId);

      return title === null ? null : `Before rename ${title}`;
    },
  }) satisfies WorkspaceLookup;

const FRESH_SHA = "30d5f580709c782e8527b488acfe4959b70c4f512f3b165206e251e47889c496";

const editsOver = (view: ReturnType<typeof itemView>, md: string, other: string) => {
  const note = view.markdown.slice(0, view.noteEnd).replace(/\n+$/u, "");

  const passages = view.groups
    .filter((group) => group.section === "note")
    .filter((_group, index, all) => index % Math.max(1, Math.floor(all.length / 3)) === 0)
    .slice(0, 3)
    .map((group, index) => ({
      newText: `${group.text} [[Fresh ${String(index)}]]\n\n![[assets/${FRESH_SHA}]]`,
      oldText: group.text,
    }));

  return [
    [{ newText: md, oldText: "" }],
    ...(note === "" ? [] : [[{ newText: other, oldText: note }]]),
    ...passages.map((passage) => [passage]),
    ...(passages.length > 1 ? [passages] : []),
  ] satisfies ViewEdit[][];
};

describe("a lookup read in one round", () => {
  for (const { md, name } of NAMING) {
    it(`reads ${name} as the workspace answering each ask at once does`, async () => {
      const off: string[] = [];

      for (const workspace of WORKSPACES) {
        const wrong = await offBy(bodyOf(md), workspace);

        if (wrong !== null) {
          off.push(`over ${workspace.name}: ${wrong}`);
        }
      }

      assert.deepStrictEqual(off, []);
    });
  }

  for (const { md, name, other, withArticle } of EVEN_NAMING.map((input, at, all) => ({
    ...input,
    other: all[(at + 1) % all.length]?.md ?? "",
    withArticle: at % 2 === 1,
  }))) {
    it(`reads an agent's edit of ${name} as one answered at once does, once its view's links are known`, async () => {
      const off: string[] = [];

      for (const workspace of WORKSPACES.slice(0, 2)) {
        const stored = workspaceLinks(beforeRenames(workspace));
        const read = readBody(md, { links: stored, newBlockId: counter("s"), wiki: stored.wiki });

        if (!read.ok) {
          continue;
        }

        const split = Math.ceil((read.blocks.length * 2) / 3);

        const blocks: BodyBlock[] = read.blocks.map((block, index) => ({
          block,
          section: withArticle && index >= split ? "article" : "note",
        }));

        const view = itemView(blocks, atOnce(workspace));

        const linked = deriveBody(blocks).links.flatMap(({ targetId }) =>
          targetId === null ? [] : [targetId],
        );

        const known: LookupAnswers = {
          fileKinds: new Map(),
          titled: new Map(),
          titles: new Map(linked.map((itemId) => [itemId, workspace.title(itemId)])),
        };

        for (const edits of editsOver(view, md, other)) {
          const edit = (lookup: WorkspaceLookup) =>
            editItemView(blocks, edits, { ...lookup, newBlockId: counter("n") });

          const wrong = await offBy(edit, workspace, known);

          if (wrong !== null) {
            off.push(`over ${workspace.name}, ${String(edits.length)} edits: ${wrong}`);
          }
        }
      }

      assert.deepStrictEqual(off, []);
    });
  }
});
