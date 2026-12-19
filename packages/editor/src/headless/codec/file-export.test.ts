import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { blobKindOfMime, UNKNOWN_FILE_TYPE } from "@repo/contract/files/file-kind";
import { dirnamePath } from "@repo/contract/knowledge/folder-path";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { blankFileFields, importedFields } from "@repo/contract/workspace/file-makes";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import type { WorkspaceSection } from "@repo/contract/workspace/workspace-nodes";

import { CODEC_NOW, withoutId } from "../../test-support/codec-ports.test-utils.ts";
import {
  importPathKind,
  importPlannedDoc,
  openPlan,
  planAssetFiles,
  planImport,
} from "./import-plan.ts";
import type { ImportEntry, PlanIds } from "./import-plan.ts";
import { exportWriter, heldShas } from "./file-export.ts";
import type { ExportedFile, ExportFile, ExportPorts } from "./file-export.ts";
import type { ImportedFile } from "./file-markdown.ts";
import { readBody } from "./read-body.ts";

const DAY = 86_400_000;

const shaOf = (hex: string) => hex.repeat(64) satisfies string;

const HELD = {
  "clip.mp4": { sha: shaOf("f"), type: "video/mp4" },
  "deck.pdf": { sha: shaOf("d"), type: "application/pdf" },
  "film.mp4": { sha: shaOf("1"), type: "video/mp4" },
  "paper.pdf": { sha: shaOf("2"), type: "application/pdf" },
  "photo.jpg": { sha: shaOf("a"), type: "image/jpeg" },
  "Q3 report.pdf": { sha: shaOf("b"), type: "application/pdf" },
  "cover.webp": { sha: shaOf("c"), type: "image/webp" },
  "whiteboard.png": { sha: shaOf("e"), type: "image/png" },
} as const;

const heldFile = (name: string) => Object.entries(HELD).find(([held]) => held === name)?.[1];

const NOTE_ID = "0195f3a0-5c1e-7000-8000-000000000001";
const LINK_ID = "0195f3a0-5c1e-7000-8000-000000000002";
const DECK_ID = "0195f3a0-5c1e-7000-8000-000000000003";
const BOARD_ID = "0195f3a0-5c1e-7000-8000-000000000004";
const GONE_ID = "0195f3a0-5c1e-7000-8000-000000000005";
const TWIN_ID = "0195f3a0-5c1e-7000-8000-000000000006";
const ODD_ID = "0195f3a0-5c1e-7000-8000-000000000007";
const TALK_ID = "0195f3a0-5c1e-7000-8000-000000000008";
const FILM_ID = "0195f3a0-5c1e-7000-8000-000000000009";
const PAPER_ID = "0195f3a0-5c1e-7000-8000-00000000000a";
const UNHELD_ID = "0195f3a0-5c1e-7000-8000-0000000000ff";

const TITLES = new Map([
  [NOTE_ID, "Launch plan"],
  [LINK_ID, "How to take smart notes"],
  [UNHELD_ID, "The old plan"],
]);

let blockIds = 0;

const newBlockId = () => {
  blockIds += 1;

  return `block-${String(blockIds)}` satisfies string;
};

const blocks = (section: WorkspaceSection, markdown: string) => {
  const read = readBody(markdown, {
    links: {
      image: (url) => {
        const out = heldFile(url);

        return out === undefined
          ? null
          : { kind: blobKindOfMime(out.type), name: url, path: url, sha: out.sha };
      },
      file: (key) => {
        const title = TITLES.get(key);

        return title === undefined ? null : { fileId: key, title };
      },
    },
    newBlockId,
  });

  if (!read.ok) {
    throw new Error(`the fixture's markdown refused: ${read.reason.kind}`);
  }

  return read.blocks.map((block) => ({ block, section })) satisfies BodyBlock[];
};

const fieldsOf = (fields: Partial<WorkspaceFileFields>) =>
  ({
    ...blankFileFields(CODEC_NOW - 30 * DAY),
    ...fields,
  }) satisfies WorkspaceFileFields;

const noteBody = (unheld: string) =>
  [
    "# Launch",
    "",
    `Read [How to take smart notes](mention:${LINK_ID}) first, then ${unheld}.`,
    "",
    "![The team](photo.jpg)",
    "",
    "![](<Q3 report.pdf>)",
    "",
    "![](clip.mp4)",
    "",
    "- [ ] ship it",
    "- [x] **write** it",
  ].join("\n") satisfies string;

const NOTE: ExportFile = {
  blocks: blocks("note", noteBody(`[the old plan](mention:${UNHELD_ID})`)),
  fields: fieldsOf({
    aliases: ["Plan B"],
    author: "Ada Lovelace",
    description: "What ships, and when.",
    lang: "en",
    pinnedAt: CODEC_NOW - DAY,
    properties: {
      "1.0": "a key that reads as a number",
      budget: { notes: "tight", q1: 100 },
      done: false,
      due: "2026-12-01",
      owner: null,
      priority: 2,
      ratio: 0.75,
      reviewers: ["Grace", "Linus"],
      status: "draft",
      summary: "line one\n---\nline three",
    },
    published: "2026-10-01",
    site: "notes.example",
    title: "Launch plan",
  }),
  folder: ["Projects", "Q4 plans"],
  id: NOTE_ID,
};

const LINK: ExportFile = {
  blocks: [
    ...blocks("note", `My take: it is the [Launch plan](mention:${NOTE_ID}) in a box.`),
    ...blocks("article", "# Smart notes\n\nThe slip-box holds:\n\n- one idea a card\n- links\n"),
  ],
  fields: fieldsOf({
    author: "Sönke Ahrens",
    coverSha: HELD["cover.webp"].sha,
    description: "A book about writing.",
    kind: "link",
    lang: "en",
    published: "2017",
    reading: { at: CODEC_NOW - 2 * DAY, state: "read" },
    site: "Example",
    title: "How to take smart notes",
    url: "https://example.com/smart-notes",
  }),
  folder: ["Reading"],
  id: LINK_ID,
};

const DECK: ExportFile = {
  blocks: blocks("note", "Notes on the deck."),
  fields: fieldsOf({
    kind: "pdf",
    originalName: "Board deck 2026.pdf",
    originalSha: HELD["deck.pdf"].sha,
    title: "Board deck 2026",
  }),
  folder: [],
  id: DECK_ID,
};

const BOARD: ExportFile = {
  blocks: [],
  fields: fieldsOf({
    coverSha: HELD["whiteboard.png"].sha,
    kind: "image",
    originalName: "whiteboard.png",
    originalSha: HELD["whiteboard.png"].sha,
    title: "whiteboard",
  }),
  folder: ["Projects"],
  id: BOARD_ID,
};

const GONE: ExportFile = {
  blocks: [],
  fields: fieldsOf({
    kind: "link",
    reading: { at: CODEC_NOW - DAY, error: "The page could not be reached.", state: "failed" },
    title: "",
    url: "https://example.com/gone",
  }),
  folder: ["Reading"],
  id: GONE_ID,
};

const TALK: ExportFile = {
  blocks: [],
  fields: fieldsOf({
    kind: "video",
    reading: { at: null, state: "pending" },
    title: "A talk on slip-boxes",
    url: "https://video.example/watch?v=slipbox#t=30",
  }),
  folder: ["Reading"],
  id: TALK_ID,
};

const TWIN: ExportFile = {
  blocks: blocks("note", "The other one."),
  fields: fieldsOf({ title: "launch plan" }),
  folder: ["Projects", "Q4 plans"],
  id: TWIN_ID,
};

const ODD: ExportFile = {
  blocks: blocks("note", "Odd."),
  fields: fieldsOf({ title: "Q3: results / next?" }),
  folder: [".hidden", "__MACOSX"],
  id: ODD_ID,
};

const FILM: ExportFile = {
  blocks: blocks("note", "Shot on the day."),
  fields: fieldsOf({
    kind: "video",
    originalName: "film.mp4",
    originalSha: HELD["film.mp4"].sha,
    title: "film",
  }),
  folder: [],
  id: FILM_ID,
};

const PAPER: ExportFile = {
  blocks: [],
  fields: fieldsOf({
    kind: "pdf",
    originalName: "paper.pdf",
    originalSha: HELD["paper.pdf"].sha,
    reading: { at: CODEC_NOW - DAY, state: "read" },
    title: "A paper",
    url: "https://example.com/paper.pdf",
  }),
  folder: ["Reading"],
  id: PAPER_ID,
};

const WORKSPACE = [NOTE, LINK, DECK, BOARD, GONE, TALK, FILM, PAPER, TWIN, ODD];

const typeOf = (sha: string) =>
  (Object.values(HELD).find((out) => out.sha === sha)?.type ?? UNKNOWN_FILE_TYPE) satisfies string;

const PORTS: ExportPorts = {
  title: (fileId) => WORKSPACE.find((file) => file.id === fileId)?.fields.title ?? null,
  typeOf,
};

const exported = (files: readonly ExportFile[]) =>
  files.map(exportWriter(PORTS)) satisfies ExportedFile[];

let planned = 0;

const IDS: PlanIds = {
  newFileId: () => {
    planned += 1;

    return `0195f3a0-5c1e-7000-8000-${String(planned).padStart(12, "0")}`;
  },
};

const entriesOf = (outs: readonly ExportedFile[]) => {
  const bytes = new Map(outs.flatMap((out) => out.files.map((held) => [held.path, held.sha])));

  return [
    ...outs.map((out) => ({ kind: "doc", path: out.path, text: out.text }) satisfies ImportEntry),
    ...[...bytes].map(([path, sha]) => ({ kind: "file", path, sha }) satisfies ImportEntry),
  ] satisfies ImportEntry[];
};

interface Reimported {
  readonly path: string;
  readonly fileId: string;
  readonly file: ImportedFile;
}

const reimport = (outs: readonly ExportedFile[]) => {
  const plan = planImport(entriesOf(outs), IDS);
  const reader = openPlan(plan);

  return plan.docs.map((doc) => {
    const text = outs.find((out) => out.path === doc.path)?.text ?? "";
    const read = importPlannedDoc(reader, doc, text, { newBlockId, now: CODEC_NOW });

    if (!read.ok) {
      throw new Error(`the import refused ${doc.path}: ${read.reason.kind}`);
    }

    return { file: read.read.file, fileId: doc.fileId, path: doc.path };
  }) satisfies Reimported[];
};

const landed = (file: ExportFile) => ({
  blocks: file.blocks.map((body) => ({ ...body, block: withoutId(body.block) })),
  fields: importedFields({
    ...file.fields,
    pinnedAt: file.fields.pinnedAt === null ? null : file.fields.savedAt,
  }),
  leftOut: 0,
});

const contentOf = (file: ImportedFile) => ({
  blocks: file.blocks.map((body) => ({ ...body, block: withoutId(body.block) })),
  fields: file.fields,
  leftOut: file.leftOut,
});

const exportedOf = (outs: readonly ExportedFile[], id: string) => {
  const out = outs.find(
    (one) => one.text.includes(`\nid: ${id}\n`) || one.text.startsWith(`---\nid: ${id}\n`),
  );

  if (out === undefined) {
    throw new Error(`no out carries ${id}`);
  }

  return out satisfies ExportedFile;
};

describe("an export read back by the import is the same workspace", () => {
  const outs = exported(WORKSPACE);
  const back = reimport(outs);

  for (const file of WORKSPACE.filter((one) => one !== ODD)) {
    it(`${JSON.stringify(file.fields.title)}: the same fields, folder, body and links`, () => {
      const read = back.find((one) => one.fileId === file.id);
      assert.strictEqual(read?.path, exportedOf(outs, file.id).path);
      assert.strictEqual(dirnamePath(read?.path ?? ""), file.folder.join("/"));
      assert.deepStrictEqual(
        read === undefined ? null : contentOf(read.file),
        landed(
          file === NOTE ? { ...file, blocks: blocks("note", noteBody("The old plan")) } : file,
        ),
      );
    });
  }

  it("writes every file's out where the import reads a note, and every out where it reads one", () => {
    for (const out of outs) {
      assert.strictEqual(importPathKind(out.path), "doc");

      for (const held of out.files) {
        assert.strictEqual(importPathKind(held.path), "file");
      }
    }
  });

  it("holds every out the workspace's files hold, and lands none as an file of its own", () => {
    const written = new Set(outs.flatMap((out) => out.files.map((held) => held.sha)));
    assert.deepStrictEqual(written, new Set(WORKSPACE.flatMap(heldShas)));
    const attached = new Set(back.flatMap(({ file }) => heldShas(file)));
    const originals = new Set(back.flatMap(({ file }) => file.fields.originalSha ?? []));
    const plan = planImport(entriesOf(outs), IDS);
    assert.deepStrictEqual(planAssetFiles(plan, { attached, originals }, IDS, CODEC_NOW), []);
  });

  it("names each out for what the file calls it, with an extension of its bytes' type", () => {
    const paths = new Set(outs.flatMap((out) => out.files.map((held) => held.path)));

    for (const path of [
      `assets/${"a".repeat(16)}/Image.jpg`,
      `assets/${"b".repeat(16)}/Q3 report.pdf`,
      `assets/covers/${HELD["cover.webp"].sha}.webp`,
      `assets/${"d".repeat(16)}/Board deck 2026.pdf`,
      `assets/${"e".repeat(16)}/whiteboard.png`,
      `assets/${"f".repeat(16)}/Video.mp4`,
    ]) {
      assert.ok(paths.has(path), path);
    }

    assert.ok(
      exportedOf(outs, NOTE_ID).text.includes(
        `![The team](../../assets/${"a".repeat(16)}/Image.jpg)`,
      ),
    );
  });

  it("tells a title another file's out goes by apart, case aside, and says the title", () => {
    const twin = exportedOf(outs, TWIN_ID);
    assert.strictEqual(twin.path, "Projects/Q4 plans/launch plan 2.md");
    assert.ok(twin.text.includes("\ntitle: launch plan\n"));
    assert.ok(!exportedOf(outs, NOTE_ID).text.includes("\ntitle:"));
  });

  it("names a out a disk takes, its folders too, and keeps the title as written", () => {
    const odd = exportedOf(outs, ODD_ID);
    assert.strictEqual(odd.path, "hidden/__MACOSX (folder)/Q3 - results - next.md");
    const read = back.find((one) => one.fileId === ODD_ID);
    assert.strictEqual(read?.file.fields.title, "Q3: results / next?");
    assert.deepStrictEqual(
      read === undefined ? null : contentOf(read.file).blocks,
      landed(ODD).blocks,
    );
  });

  it("names an unread address's out as its card does, and keeps it untitled", () => {
    const gone = exportedOf(outs, GONE_ID);
    assert.match(gone.path, /^Reading\/example\.com - gone\.md$/u);
    assert.ok(gone.text.includes('\ntitle: ""\n'));
  });

  it("spells no property it could not read back", () => {
    assert.deepStrictEqual(
      outs.map((out) => out.leftOut),
      WORKSPACE.map(() => 0),
    );
  });
});

const exportedAlone = (fields: Partial<WorkspaceFileFields>) => {
  const file: ExportFile = { blocks: [], fields: fieldsOf(fields), folder: [], id: NOTE_ID };
  const [out] = exported([file]);

  if (out === undefined) {
    throw new Error("the export wrote nothing");
  }

  const [read] = reimport([out]);

  return { out, file: read?.file };
};

describe("a property no key of the out can spell", () => {
  it("is left out where a field writes its key, or where the import would read it as a field", () => {
    const { out, file } = exportedAlone({
      properties: { id: "mine", kept: "yes", url: "https://example.com/not-mine" },
      title: "Keys",
    });

    assert.strictEqual(out.leftOut, 2);
    assert.strictEqual(out.text.match(/^id:/gmu)?.length, 1);
    assert.ok(!out.text.includes("url:"));
    assert.strictEqual(file?.fields.url, null);
    assert.deepStrictEqual(file?.fields.properties, { kept: "yes" });
  });
});
