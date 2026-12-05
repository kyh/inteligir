import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importedFieldsSchema } from "@repo/contract/library/library-item";
import { ITEM_FIELD_CAPS } from "@repo/contract/items/item-field-caps";
import { kindHolds } from "@repo/contract/items/item-kind";
import { importedItemSchema } from "@repo/contract/rpc/library-contract";
import type { ImportedFields } from "@repo/contract/library/library-item";
import { collectFileShas } from "@repo/contract/library/library-nodes";
import type { LibraryBlock, LibraryNode } from "@repo/contract/library/library-nodes";

import { CODEC_NOW, withoutId } from "../../test-support/codec-ports.test-utils.ts";
import { basenamePath, dirnamePath } from "@repo/contract/knowledge/folder-path";

import {
  importPathKind,
  importPlannedDoc,
  openPlan,
  planFileItems,
  planImport,
  unwrapExport,
} from "./import-plan.ts";
import type { ImportEntry, PlanIds } from "./import-plan.ts";

const PROJECT_ID = "0195f3a0-5c1e-7000-8000-00000000000a";
const PAGE_ID = "0195f3a0-5c1e-7000-8000-00000000000b";

const OBSIDIAN_VAULT = {
  ".obsidian/app.json": '{"theme":"moonstone"}',
  "Notes/Daily.md": [
    "# Daily",
    "",
    "See [[Project X#^goal]], [[Project X|the project]], [[PX]] and [[Missing]].",
    "",
    "An ==important== line %%not shown%% under #log and #log/today.",
    "",
    "![[shot.png|300]]",
    "",
    "![[board.canvas]]",
    "",
    `By id: [[Renamed|${PROJECT_ID}]]`,
    "",
  ].join("\n"),
  "Projects/Project X.md": [
    "---",
    `id: ${PROJECT_ID}`,
    "aliases: [PX]",
    "tags: [work]",
    "status: active",
    "---",
    "",
    "The goal is shipping. ^goal",
    "",
    "| a | b |",
    "| - | - |",
    "| 1 | 2 |",
    "",
    "^tbl",
    "",
  ].join("\n"),
  "Inbox/Read later.md": [
    "---",
    `id: ${PAGE_ID}`,
    "kind: link",
    "url: https://example.com/read",
    "saved: 2026-05-01T10:00:00Z",
    "fetched: 2026-05-01T10:00:05Z",
    "---",
    "",
    "![](assets/covers/0123456789abcdef.jpg)",
    "",
    ":::article",
    "",
    "The page says a passage here, with #hashtag text.",
    "",
    ":::",
    "",
  ].join("\n"),
} satisfies Record<string, string>;

const PAST_A_LINE = "a".repeat(ITEM_FIELD_CAPS.line + 1);

const LONG_ALIASES = Array.from(
  { length: ITEM_FIELD_CAPS.listEntries },
  (_, index) => `- ${String(index).padStart(3, "0")}${"a".repeat(ITEM_FIELD_CAPS.line - 3)}`,
);

const BIG = "x".repeat(ITEM_FIELD_CAPS.propertiesBytes / 2);

const HOSTILE_NOTES = {
  "Aliases.md": `---\naliases:\n${LONG_ALIASES.join("\n")}\n---\nBody.\n`,
  "Big.md": `---\nfirst: ${BIG}\nsecond: ${BIG}\n---\nBody.\n`,
  "Folder.md": "---\nkind: folder\n---\nBody.\n",
  "Key.md": `---\n${PAST_A_LINE}: value\n'': empty\n---\nBody.\n`,
  "List.md": "---\nkind: list\n---\nBody.\n",
  "Old.md": "---\nsaved: 1965-01-01\nurl: https://a.com\nfetched: 1960-05-01\n---\nBody.\n",
  "Pdf.md": "---\nkind: pdf\n---\nBody.\n",
  "Tag.md": `---\ntags: [ok, ${PAST_A_LINE}]\n---\nBody.\n`,
} satisfies Record<string, string>;

const shaOf = (path: string) =>
  [...path]
    .map((char) => (char.codePointAt(0) ?? 0).toString(16).padStart(2, "0"))
    .join("")
    .padEnd(64, "0")
    .slice(0, 64);

const BINARIES = new Map(
  [
    "assets/shot.png",
    "assets/covers/0123456789abcdef.jpg",
    "board.canvas",
    "Untitled.base",
    "orphan.pdf",
    "Reports/Q3 report.docx",
    "Projects/Specs/spec.pdf",
    "assets/covers/fedcba9876543210.jpg",
  ].map((path) => [path, shaOf(path)]),
);

const counters = () => {
  let next = 0;

  const mint = (prefix: string) => () => {
    next += 1;

    return `${prefix}${String(next)}`;
  };

  let uuid = 0;

  return {
    newBlockId: mint("b"),
    newItemId: () => {
      uuid += 1;

      return `0195f3a0-5c1e-7000-9000-${String(uuid).padStart(12, "0")}`;
    },
  } satisfies PlanIds & { newBlockId: () => string };
};

interface LibraryItem {
  readonly itemId: string;
  readonly folderPath: string;
  readonly fields: ImportedFields;
  readonly blocks: readonly { block: LibraryBlock; section: "note" | "article" }[];
}

interface Folder {
  readonly id: string;
  readonly parentId: string | null;
  readonly name: string;
}

interface ReadLibrary {
  readonly items: LibraryItem[];
  readonly folders: Folder[];
  readonly skipped: string[];
}

const foldersOf = (items: readonly LibraryItem[]) => {
  const paths = new Set<string>();

  for (const item of items) {
    for (let path = item.folderPath; path !== ""; path = dirnamePath(path)) {
      paths.add(path);
    }
  }

  return [...paths].map((path) => {
    const parent = dirnamePath(path);

    return { id: path, name: basenamePath(path), parentId: parent === "" ? null : parent };
  });
};

const readFolder = (
  files: Readonly<Record<string, string>>,
  binaries: ReadonlyMap<string, string>,
) => {
  const ids = counters();
  const skipped: string[] = [];
  const entries: ImportEntry[] = [];
  const texts = new Map<string, string>();

  const listed = unwrapExport([
    ...Object.entries(files).map(([path, text]) => ({ path, text })),
    ...[...binaries].map(([path, sha]) => ({ path, sha })),
  ]);

  for (const entry of listed) {
    const { path } = entry;
    const kind = importPathKind(path);

    if ("sha" in entry) {
      if (kind === "file") {
        entries.push({ kind, path, sha: entry.sha });
      } else {
        skipped.push(path);
      }
    } else if (kind === "doc") {
      entries.push({ kind, path, text: entry.text });
      texts.set(path, entry.text);
    } else if (kind === "skipped") {
      skipped.push(path);
    }
  }

  const plan = planImport(entries, ids);
  const reader = openPlan(plan);
  const attached = new Set<string>();
  const originals = new Set<string>();
  const items: LibraryItem[] = [];

  for (const doc of plan.docs) {
    const read = importPlannedDoc(reader, doc, texts.get(doc.path) ?? "", {
      ...ids,
      now: CODEC_NOW,
    });

    if (!read.ok) {
      throw new Error(`${read.path}: ${read.reason.kind}`);
    }

    const { coverSha, originalSha } = read.read.item.fields;

    for (const sha of [coverSha, originalSha]) {
      if (sha !== null) {
        attached.add(sha);
      }
    }

    for (const { block } of read.read.item.blocks) {
      collectFileShas(block, attached);
    }

    if (originalSha !== null) {
      originals.add(originalSha);
    }

    items.push({
      blocks: read.read.item.blocks,
      fields: read.read.item.fields,
      folderPath: dirnamePath(doc.path),
      itemId: doc.itemId,
    });
  }

  for (const item of planFileItems(plan, { attached, originals }, ids, CODEC_NOW)) {
    items.push({ ...item, blocks: [] });
  }

  return { folders: foldersOf(items), items, skipped } satisfies ReadLibrary;
};

const byTitle = (library: ReadLibrary, title: string) => {
  const item = library.items.find((candidate) => candidate.fields.title === title);

  if (item === undefined) {
    throw new Error(`no item titled ${title}`);
  }

  return item;
};

const nodesOf = (item: LibraryItem) => {
  const all: LibraryNode[] = [];

  const walk = (node: LibraryNode) => {
    all.push(node);

    if (!("text" in node)) {
      for (const child of node.children) {
        walk(child);
      }
    }
  };

  for (const { block } of item.blocks) {
    walk(block);
  }

  return all;
};

const textOf = (item: LibraryItem) =>
  nodesOf(item)
    .flatMap((node) => ("text" in node ? [node.text] : []))
    .join("");

describe("an Obsidian vault read into the library", () => {
  const library = readFolder(OBSIDIAN_VAULT, BINARIES);
  const daily = byTitle(library, "Daily");
  const project = byTitle(library, "Project X");

  it("skips Obsidian's settings", () => {
    assert.deepStrictEqual(library.skipped, [".obsidian/app.json"]);
    assert.deepStrictEqual(library.items.map((item) => item.fields.title).toSorted(), [
      "Daily",
      "Project X",
      "Q3 report",
      "Read later",
      "Untitled",
      "board",
      "orphan",
      "spec",
    ]);
  });

  it("reads an AGENTS.md at the root as a note like any other", () => {
    const { items, skipped } = readFolder({ "AGENTS.md": "File under Inbox.\n" }, new Map());
    assert.deepStrictEqual(
      items.map((item) => [item.fields.title, item.folderPath]),
      [["AGENTS", ""]],
    );
    assert.deepStrictEqual(skipped, []);
  });

  it("makes no item of a cover no item holds", () => {
    assert.strictEqual(
      library.items.some(
        (item) => item.fields.originalSha === shaOf("assets/covers/fedcba9876543210.jpg"),
      ),
      false,
    );
  });

  it("files every item in its folder", () => {
    assert.strictEqual(daily.folderPath, "Notes");
    assert.strictEqual(project.folderPath, "Projects");
    assert.strictEqual(byTitle(library, "orphan").folderPath, "");
    assert.strictEqual(byTitle(library, "spec").folderPath, "Projects/Specs");
  });

  it("links a page by path, name and alias, its anchor and alias dropped, and leaves a miss its text", () => {
    const links = nodesOf(daily).flatMap((node) =>
      "type" in node && node.type === "mention" ? [node] : [],
    );

    assert.deepStrictEqual(
      links.map(({ key, value }) => ({ key, value })),
      [
        { key: PROJECT_ID, value: "Project X" },
        { key: PROJECT_ID, value: "Project X" },
        { key: PROJECT_ID, value: "Project X" },
      ],
    );
    assert.ok(textOf(daily).includes(" and [[Missing]]."));
    assert.ok(textOf(daily).includes(`By id: [[Renamed|${PROJECT_ID}]]`));
  });

  it("keeps a `^ref` the words it is: no block is named by one", () => {
    assert.deepStrictEqual(
      project.blocks.map(({ block }) => block.type),
      ["p", "table", "p"],
    );
    assert.ok(textOf(project).includes("The goal is shipping. ^goal"));
    assert.ok(textOf(project).includes("^tbl"));
  });

  it("keeps a comment, a highlight and a tag the text they are", () => {
    assert.ok(
      textOf(daily).includes("An ==important== line %%not shown%% under #log and #log/today."),
    );
  });

  it("reads a link an earlier version wrote by its item's id, and one to no item as its words", () => {
    const { items } = readFolder(
      {
        "Beta.md": `---\nid: ${PROJECT_ID}\n---\nBeta's words.\n`,
        "Alpha.md": `See [Old title](mention:${PROJECT_ID}) and [Gone](mention:0195f3a0-5c1e-7000-8000-0000000000ff).\n`,
      },
      new Map(),
    );

    const alpha = items.find((item) => item.fields.title === "Alpha");
    assert.strictEqual(alpha?.blocks.map(({ block }) => block).length, 1);
    assert.partialDeepStrictEqual(
      alpha?.blocks.map(({ block }) => block),
      [
        {
          children: [
            { text: "See " },
            { key: PROJECT_ID, type: "mention", value: "Beta" },
            { text: " and Gone." },
          ],
          type: "p",
        },
      ],
    );
    assert.strictEqual(alpha?.blocks[0]?.block.children.length, 3);
  });

  it("links an id two files share to the first, which keeps it", () => {
    const { items } = readFolder(
      {
        "Beta.md": `---\nid: ${PROJECT_ID}\n---\nBeta's words.\n`,
        "Beta copy.md": `---\nid: ${PROJECT_ID.toUpperCase()}\n---\nBeta's words.\n`,
        "Alpha.md": `See [Old title](mention:${PROJECT_ID}).\n`,
      },
      new Map(),
    );

    const alpha = items.find((item) => item.fields.title === "Alpha");
    const copy = items.find((item) => item.fields.title === "Beta copy");

    assert.notStrictEqual(copy?.itemId, PROJECT_ID);
    assert.partialDeepStrictEqual(
      alpha?.blocks.map(({ block }) => block),
      [
        {
          children: [
            { text: "See " },
            { key: PROJECT_ID, type: "mention", value: "Beta" },
            { text: "." },
          ],
          type: "p",
        },
      ],
    );
  });

  it("plans no more aliases than an item holds", () => {
    const aliases = Array.from(
      { length: ITEM_FIELD_CAPS.listEntries + 1 },
      (_, index) => `- a${String(index)}`,
    );

    const plan = planImport(
      [{ kind: "doc", path: "Many.md", text: `---\naliases:\n${aliases.join("\n")}\n---\n` }],
      counters(),
    );

    assert.strictEqual(plan.docs[0]?.aliases.length, ITEM_FIELD_CAPS.listEntries);
  });

  it("embeds an image with its width and a canvas as a file, and keeps the canvas an item", () => {
    const media = daily.blocks.flatMap(({ block }) =>
      block.type === "img" || block.type === "file" ? [block] : [],
    );

    assert.strictEqual(media.length, 2);
    assert.partialDeepStrictEqual(media, [
      { sha: shaOf("assets/shot.png"), type: "img", width: 300 },
      { name: "board.canvas", sha: shaOf("board.canvas"), type: "file" },
    ]);
    assert.partialDeepStrictEqual(byTitle(library, "board").fields, {
      kind: "file",
      originalName: "board.canvas",
      originalSha: shaOf("board.canvas"),
    });
    assert.partialDeepStrictEqual(byTitle(library, "orphan").fields, {
      kind: "pdf",
      originalSha: shaOf("orphan.pdf"),
    });
  });

  it("makes a picture no note shows an item that is its own cover", () => {
    const sha = shaOf("Photos/shot.png");
    const { items } = readFolder({}, new Map([["Photos/shot.png", sha]]));
    assert.strictEqual(items.length, 1);
    assert.partialDeepStrictEqual(items, [
      {
        fields: {
          coverSha: sha,
          kind: "image",
          originalName: "shot.png",
          originalSha: sha,
          reading: { state: "none" },
          savedAt: CODEC_NOW,
          title: "shot",
        },
        folderPath: "Photos",
      },
    ]);
  });

  it("makes every item's fields ones the cell's row takes", () => {
    for (const { fields } of library.items) {
      assert.strictEqual(
        importedFieldsSchema.safeParse(fields).error?.issues,
        undefined,
        fields.title,
      );
      assert.strictEqual(kindHolds(fields), true, fields.title);
    }
  });

  it("plans every note of frontmatter no field takes as written as an item the library takes", () => {
    const hostile = readFolder(HOSTILE_NOTES, new Map());
    assert.deepStrictEqual(hostile.items.map((item) => item.fields.title).toSorted(), [
      "Aliases",
      "Big",
      "Folder",
      "Key",
      "List",
      "Old",
      "Pdf",
      "Tag",
    ]);

    for (const { blocks, fields, itemId } of hostile.items) {
      const sent = { blocks, cover: null, fields, folder: null, id: itemId, kind: "new" };
      assert.strictEqual(importedItemSchema.safeParse(sent).error?.issues, undefined, fields.title);
      assert.strictEqual(kindHolds(fields), true, fields.title);
      assert.strictEqual(fields.kind, "note", fields.title);
    }

    assert.partialDeepStrictEqual(byTitle(hostile, "Old").fields, {
      properties: { fetched: "1960-05-01" },
      savedAt: CODEC_NOW,
    });
  });

  for (const name of ["a%20b.png", "100%.png", "a b.png"]) {
    it(`embeds ${name} as the bytes it names`, () => {
      const sha = shaOf(name);
      const { items } = readFolder({ "Note.md": `![[${name}]]\n` }, new Map([[name, sha]]));
      assert.deepStrictEqual(
        items.map((item) => item.fields.title),
        ["Note"],
      );
      assert.strictEqual(items[0]?.blocks.map(({ block }) => block).length, 1);
      assert.partialDeepStrictEqual(
        items[0]?.blocks.map(({ block }) => block),
        [{ sha, type: "img" }],
      );
    });
  }

  it("keeps a property no field reads, and the item's own id", () => {
    assert.strictEqual(project.itemId, PROJECT_ID);
    assert.partialDeepStrictEqual(project.fields, {
      aliases: ["PX"],
      properties: { status: "active" },
      tags: ["work"],
    });
    assert.deepStrictEqual([project.fields.aliases, project.fields.tags], [["PX"], ["work"]]);
  });

  it("reads a saved link: its cover and its page", () => {
    const page = byTitle(library, "Read later");
    assert.partialDeepStrictEqual(page.fields, {
      coverSha: shaOf("assets/covers/0123456789abcdef.jpg"),
      reading: { state: "read" },
    });
    assert.deepStrictEqual(
      page.blocks.map(({ section }) => section),
      ["article"],
    );
    assert.ok(textOf(page).includes("with #hashtag text."));
  });
});

const contentOf = (library: ReadLibrary) =>
  library.items
    .map((item) => ({
      blocks: item.blocks.map((placed) => ({ ...placed, block: withoutId(placed.block) })),
      fields: item.fields,
      folderPath: item.folderPath,
    }))
    .toSorted((a, b) => a.fields.title.localeCompare(b.fields.title));

describe("a path in a folder of bytes", () => {
  for (const name of [".env", ".gitignore", "notes.md", "Thumbs.db.bak"]) {
    it(`reads ${name} as a file in a bytes folder`, () => {
      assert.strictEqual(importPathKind(`assets/0123456789abcdef/${name}`), "file");
    });
  }

  for (const [name, kind] of [
    [".hidden.png", "image"],
    ["scan.PDF", "pdf"],
    ["notes.md", "file"],
    [".env", "file"],
  ] as const) {
    it(`plans ${name} as the ${kind} its name's type says`, () => {
      const plan = planImport(
        [{ kind: "file", path: `assets/0123456789abcdef/${name}`, sha: shaOf(name) }],
        counters(),
      );

      assert.deepStrictEqual(
        plan.files.map((file) => file.kind),
        [kind],
      );
    });
  }
});

describe("a folder an export was unpacked to", () => {
  const TOP = "Library 2026-11-07";

  const under: <Value>(entries: Iterable<readonly [string, Value]>) => [string, Value][] = <Value>(
    entries: Iterable<readonly [string, Value]>,
  ) => [...entries].map(([path, value]) => [`${TOP}/${path}`, value]);

  const litter = {
    ".DS_Store": "left by Finder",
    [`${TOP}/.DS_Store`]: "left by Finder",
    [`__MACOSX/${TOP}/._Daily.md`]: "left by the Mac's zip",
  };

  it("reads as the folder itself, what a Mac's Compress adds passed over", () => {
    const plain = readFolder(OBSIDIAN_VAULT, BINARIES);

    const wrapped = readFolder(
      { ...Object.fromEntries(under(Object.entries(OBSIDIAN_VAULT))), ...litter },
      new Map(under(BINARIES)),
    );

    assert.deepStrictEqual(contentOf(wrapped), contentOf(plain));
    assert.deepStrictEqual(
      wrapped.skipped.toSorted(),
      [...plain.skipped, ".DS_Store", ".DS_Store", `__MACOSX/${TOP}/._Daily.md`].toSorted(),
    );
  });

  it("takes a kept file for the mark of an export", () => {
    assert.deepStrictEqual(
      unwrapExport([{ path: `${TOP}/assets/shot.png` }, { path: `${TOP}/Filed/Spec.md` }]),
      [{ path: "assets/shot.png" }, { path: "Filed/Spec.md" }],
    );
  });

  for (const [_zip, paths] of [
    ["a folder with no mark of an export", ["MyVault/.obsidian/app.json", "MyVault/Daily.md"]],
    ["a file beside the folder", [`${TOP}/assets/shot.png`, "Stray.md"]],
    ["a second folder beside it", [`${TOP}/assets/shot.png`, "Other/Note.md"]],
    ["an export at the root", ["assets/shot.png", "Daily.md"]],
    ["an export whose only folder is its assets", ["assets/shot.png"]],
    ["nothing but what a Mac left", ["__MACOSX/assets/._shot.png"]],
    ["a mark that is a file", [`${TOP}/assets`, `${TOP}/Daily.md`]],
  ] as const) {
    it(`keeps ${_zip}`, () => {
      const entries = paths.map((path) => ({ path }));
      assert.deepStrictEqual(unwrapExport(entries), entries);
    });
  }

  it("keeps an Obsidian vault's folder as a folder", () => {
    const { folders, items } = readFolder({ "MyVault/Notes/Daily.md": "A note.\n" }, new Map());
    assert.deepStrictEqual(
      items.map((item) => item.folderPath),
      ["MyVault/Notes"],
    );
    assert.deepStrictEqual(folders.map((folder) => folder.name).toSorted(), ["MyVault", "Notes"]);
  });
});
