import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importedFieldsSchema } from "@repo/contract/workspace/workspace-file";
import { FILE_FIELD_CAPS } from "@repo/contract/files/file-field-caps";
import { kindHolds } from "@repo/contract/files/file-kind";
import { importedFileSchema } from "@repo/contract/rpc/workspace-contract";
import type { ImportedFields } from "@repo/contract/workspace/workspace-file";
import { collectFileShas } from "@repo/contract/workspace/workspace-nodes";
import type { WorkspaceBlock, WorkspaceNode } from "@repo/contract/workspace/workspace-nodes";

import { CODEC_NOW, withoutId } from "../../test-support/codec-ports.test-utils.ts";
import { basenamePath, dirnamePath } from "@repo/contract/knowledge/folder-path";

import {
  importPathKind,
  importPlannedDoc,
  openPlan,
  planAssetFiles,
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

const PAST_A_LINE = "a".repeat(FILE_FIELD_CAPS.line + 1);

const LONG_ALIASES = Array.from(
  { length: FILE_FIELD_CAPS.listEntries },
  (_, index) => `- ${String(index).padStart(3, "0")}${"a".repeat(FILE_FIELD_CAPS.line - 3)}`,
);

const BIG = "x".repeat(FILE_FIELD_CAPS.propertiesBytes / 2);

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
    newFileId: () => {
      uuid += 1;

      return `0195f3a0-5c1e-7000-9000-${String(uuid).padStart(12, "0")}`;
    },
  } satisfies PlanIds & { newBlockId: () => string };
};

interface WorkspaceFile {
  readonly fileId: string;
  readonly folderPath: string;
  readonly fields: ImportedFields;
  readonly blocks: readonly { block: WorkspaceBlock; section: "note" | "article" }[];
}

interface Folder {
  readonly id: string;
  readonly parentId: string | null;
  readonly name: string;
}

interface ReadWorkspace {
  readonly files: WorkspaceFile[];
  readonly folders: Folder[];
  readonly skipped: string[];
}

const foldersOf = (files: readonly WorkspaceFile[]) => {
  const paths = new Set<string>();

  for (const file of files) {
    for (let path = file.folderPath; path !== ""; path = dirnamePath(path)) {
      paths.add(path);
    }
  }

  return [...paths].map((path) => {
    const parent = dirnamePath(path);

    return { id: path, name: basenamePath(path), parentId: parent === "" ? null : parent };
  });
};

const readFolder = (
  vault: Readonly<Record<string, string>>,
  binaries: ReadonlyMap<string, string>,
) => {
  const ids = counters();
  const skipped: string[] = [];
  const entries: ImportEntry[] = [];
  const texts = new Map<string, string>();

  const listed = unwrapExport([
    ...Object.entries(vault).map(([path, text]) => ({ path, text })),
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
  const files: WorkspaceFile[] = [];

  for (const doc of plan.docs) {
    const read = importPlannedDoc(reader, doc, texts.get(doc.path) ?? "", {
      ...ids,
      now: CODEC_NOW,
    });

    if (!read.ok) {
      throw new Error(`${read.path}: ${read.reason.kind}`);
    }

    const { coverSha, originalSha } = read.read.file.fields;

    for (const sha of [coverSha, originalSha]) {
      if (sha !== null) {
        attached.add(sha);
      }
    }

    for (const { block } of read.read.file.blocks) {
      collectFileShas(block, attached);
    }

    if (originalSha !== null) {
      originals.add(originalSha);
    }

    files.push({
      blocks: read.read.file.blocks,
      fields: read.read.file.fields,
      folderPath: dirnamePath(doc.path),
      fileId: doc.fileId,
    });
  }

  for (const file of planAssetFiles(plan, { attached, originals }, ids, CODEC_NOW)) {
    files.push({ ...file, blocks: [] });
  }

  return { folders: foldersOf(files), files, skipped } satisfies ReadWorkspace;
};

const byTitle = (workspace: ReadWorkspace, title: string) => {
  const file = workspace.files.find((candidate) => candidate.fields.title === title);

  if (file === undefined) {
    throw new Error(`no file titled ${title}`);
  }

  return file;
};

const nodesOf = (file: WorkspaceFile) => {
  const all: WorkspaceNode[] = [];

  const walk = (node: WorkspaceNode) => {
    all.push(node);

    if (!("text" in node)) {
      for (const child of node.children) {
        walk(child);
      }
    }
  };

  for (const { block } of file.blocks) {
    walk(block);
  }

  return all;
};

const textOf = (file: WorkspaceFile) =>
  nodesOf(file)
    .flatMap((node) => ("text" in node ? [node.text] : []))
    .join("");

describe("an Obsidian vault read into the workspace", () => {
  const workspace = readFolder(OBSIDIAN_VAULT, BINARIES);
  const daily = byTitle(workspace, "Daily");
  const project = byTitle(workspace, "Project X");

  it("skips Obsidian's settings", () => {
    assert.deepStrictEqual(workspace.skipped, [".obsidian/app.json"]);
    assert.deepStrictEqual(workspace.files.map((file) => file.fields.title).toSorted(), [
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
    const { files, skipped } = readFolder({ "AGENTS.md": "File under Inbox.\n" }, new Map());
    assert.deepStrictEqual(
      files.map((file) => [file.fields.title, file.folderPath]),
      [["AGENTS", ""]],
    );
    assert.deepStrictEqual(skipped, []);
  });

  it("makes no file of a cover no file holds", () => {
    assert.strictEqual(
      workspace.files.some(
        (file) => file.fields.originalSha === shaOf("assets/covers/fedcba9876543210.jpg"),
      ),
      false,
    );
  });

  it("files every file in its folder", () => {
    assert.strictEqual(daily.folderPath, "Notes");
    assert.strictEqual(project.folderPath, "Projects");
    assert.strictEqual(byTitle(workspace, "orphan").folderPath, "");
    assert.strictEqual(byTitle(workspace, "spec").folderPath, "Projects/Specs");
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

  it("reads a link an earlier version wrote by its file's id, and one to no file as its words", () => {
    const { files } = readFolder(
      {
        "Beta.md": `---\nid: ${PROJECT_ID}\n---\nBeta's words.\n`,
        "Alpha.md": `See [Old title](mention:${PROJECT_ID}) and [Gone](mention:0195f3a0-5c1e-7000-8000-0000000000ff).\n`,
      },
      new Map(),
    );

    const alpha = files.find((file) => file.fields.title === "Alpha");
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

  it("links an id two vault share to the first, which keeps it", () => {
    const { files } = readFolder(
      {
        "Beta.md": `---\nid: ${PROJECT_ID}\n---\nBeta's words.\n`,
        "Beta copy.md": `---\nid: ${PROJECT_ID.toUpperCase()}\n---\nBeta's words.\n`,
        "Alpha.md": `See [Old title](mention:${PROJECT_ID}).\n`,
      },
      new Map(),
    );

    const alpha = files.find((file) => file.fields.title === "Alpha");
    const copy = files.find((file) => file.fields.title === "Beta copy");

    assert.notStrictEqual(copy?.fileId, PROJECT_ID);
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

  it("plans no more aliases than an file holds", () => {
    const aliases = Array.from(
      { length: FILE_FIELD_CAPS.listEntries + 1 },
      (_, index) => `- a${String(index)}`,
    );

    const plan = planImport(
      [{ kind: "doc", path: "Many.md", text: `---\naliases:\n${aliases.join("\n")}\n---\n` }],
      counters(),
    );

    assert.strictEqual(plan.docs[0]?.aliases.length, FILE_FIELD_CAPS.listEntries);
  });

  it("embeds an image with its width and a canvas as a file, and keeps the canvas an file", () => {
    const media = daily.blocks.flatMap(({ block }) =>
      block.type === "img" || block.type === "file" ? [block] : [],
    );

    assert.strictEqual(media.length, 2);
    assert.partialDeepStrictEqual(media, [
      { sha: shaOf("assets/shot.png"), type: "img", width: 300 },
      { name: "board.canvas", sha: shaOf("board.canvas"), type: "file" },
    ]);
    assert.partialDeepStrictEqual(byTitle(workspace, "board").fields, {
      kind: "file",
      originalName: "board.canvas",
      originalSha: shaOf("board.canvas"),
    });
    assert.partialDeepStrictEqual(byTitle(workspace, "orphan").fields, {
      kind: "pdf",
      originalSha: shaOf("orphan.pdf"),
    });
  });

  it("makes a picture no note shows an file that is its own cover", () => {
    const sha = shaOf("Photos/shot.png");
    const { files } = readFolder({}, new Map([["Photos/shot.png", sha]]));
    assert.strictEqual(files.length, 1);
    assert.partialDeepStrictEqual(files, [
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

  it("makes every file's fields ones the cell's row takes", () => {
    for (const { fields } of workspace.files) {
      assert.strictEqual(
        importedFieldsSchema.safeParse(fields).error?.issues,
        undefined,
        fields.title,
      );
      assert.strictEqual(kindHolds(fields), true, fields.title);
    }
  });

  it("plans every note of frontmatter no field takes as written as an file the workspace takes", () => {
    const hostile = readFolder(HOSTILE_NOTES, new Map());
    assert.deepStrictEqual(hostile.files.map((file) => file.fields.title).toSorted(), [
      "Aliases",
      "Big",
      "Folder",
      "Key",
      "List",
      "Old",
      "Pdf",
      "Tag",
    ]);

    for (const { blocks, fields, fileId } of hostile.files) {
      const sent = { blocks, cover: null, fields, folder: null, id: fileId, kind: "new" };
      assert.strictEqual(importedFileSchema.safeParse(sent).error?.issues, undefined, fields.title);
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
      const { files } = readFolder({ "Note.md": `![[${name}]]\n` }, new Map([[name, sha]]));
      assert.deepStrictEqual(
        files.map((file) => file.fields.title),
        ["Note"],
      );
      assert.strictEqual(files[0]?.blocks.map(({ block }) => block).length, 1);
      assert.partialDeepStrictEqual(
        files[0]?.blocks.map(({ block }) => block),
        [{ sha, type: "img" }],
      );
    });
  }

  it("keeps a property no field reads, and the file's own id", () => {
    assert.strictEqual(project.fileId, PROJECT_ID);
    assert.partialDeepStrictEqual(project.fields, {
      aliases: ["PX"],
      properties: { status: "active", tags: ["work"] },
    });
  });

  it("reads a saved link: its cover and its page", () => {
    const page = byTitle(workspace, "Read later");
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

const contentOf = (workspace: ReadWorkspace) =>
  workspace.files
    .map((file) => ({
      blocks: file.blocks.map((placed) => ({ ...placed, block: withoutId(placed.block) })),
      fields: file.fields,
      folderPath: file.folderPath,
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
        plan.assets.map((file) => file.kind),
        [kind],
      );
    });
  }
});

describe("a folder an export was unpacked to", () => {
  const TOP = "Workspace 2026-11-07";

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
    const { folders, files } = readFolder({ "MyVault/Notes/Daily.md": "A note.\n" }, new Map());
    assert.deepStrictEqual(
      files.map((file) => file.folderPath),
      ["MyVault/Notes"],
    );
    assert.deepStrictEqual(folders.map((folder) => folder.name).toSorted(), ["MyVault", "Notes"]);
  });
});
