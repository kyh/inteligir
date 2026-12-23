import { bytesFolderPath } from "@repo/contract/files/file-kind";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { noteFixture, paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { BlobReader, TextWriter, ZipReader } from "@zip.js/zip.js/lib/zip-core-native.js";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ExportWorkspace, WholeFile } from "./export-workspace.ts";
import type { ExportNews } from "./export-news.ts";
import { EXPORT_INTERRUPTED, exportWorkspace } from "./export-writing.ts";

const PICTURE = "a".repeat(64);
const NOTES_FILE = "b".repeat(64);
const REPORT = "c".repeat(64);

const PROJECTS = "0195f3a0-5c1e-7000-8000-0000000000f1";
const Q4 = "0195f3a0-5c1e-7000-8000-0000000000f2";

const PLAN = "0195f3a0-5c1e-7000-8000-000000000001";
const IDEAS = "0195f3a0-5c1e-7000-8000-000000000002";
const DELETED = "0195f3a0-5c1e-7000-8000-000000000003";
const PURGED = "0195f3a0-5c1e-7000-8000-000000000004";
const DECK = "0195f3a0-5c1e-7000-8000-000000000005";

const note = (blocks: readonly BodyBlock["block"][]) =>
  blocks.map((block) => ({ block, section: "note" })) satisfies BodyBlock[];

const picture: BodyBlock["block"] = {
  children: [{ text: "" }],
  id: "pic",
  sha: PICTURE,
  type: "img",
};

const notesFile: BodyBlock["block"] = {
  children: [{ text: "" }],
  id: "notes",
  name: "notes.txt",
  sha: NOTES_FILE,
  type: "file",
};

const file = (id: string, fields: Partial<WorkspaceFileFields>, blocks: BodyBlock[] = []) =>
  ({
    blocks,
    fields: noteFixture(fields),
    id,
  }) satisfies WholeFile;

const WORKSPACE: readonly WholeFile[] = [
  file(PLAN, { parentId: Q4, title: "Launch plan" }, [
    ...note([
      {
        children: [
          { text: "See " },
          { children: [{ text: "" }], key: IDEAS, type: "mention", value: "Ideas" },
          { text: "." },
        ],
        id: "p1",
        type: "p",
      },
      picture,
      notesFile,
    ]),
  ]),
  file(
    IDEAS,
    { title: "Ideas" },
    note([paragraph("p2", "Some ideas."), { ...picture, id: "pic2" }]),
  ),
  file(DELETED, { deletedAt: 1_700_000_000_000, title: "Gone since" }),
  file(PURGED, { title: "Purged since" }),
  file(DECK, { kind: "pdf", originalName: "deck.pdf", originalSha: REPORT, title: "Deck" }),
];

const FILES = new Map([
  [PICTURE, new Blob(["png bytes"], { type: "image/png" })],
  [NOTES_FILE, new Blob(["plain words"], { type: "text/plain" })],
]);

const fakeWorkspace = (options: { readonly failOn?: string } = {}) => {
  const reads = new Map<string, number>();
  const pages = [WORKSPACE.slice(0, 2), WORKSPACE.slice(1)];

  const workspace: ExportWorkspace = {
    attachments: async () => await Promise.resolve([]),
    blob: async (sha) => {
      reads.set(sha, (reads.get(sha) ?? 0) + 1);

      return await Promise.resolve(FILES.get(sha) ?? null);
    },
    folders: async () =>
      await Promise.resolve([
        { id: PROJECTS, parentId: null, title: "Projects" },
        { id: Q4, parentId: PROJECTS, title: "Q4" },
      ]),
    file: async (id) => {
      if (id === options.failOn) {
        throw new Error("no answer");
      }

      return await Promise.resolve(
        id === PURGED ? null : (WORKSPACE.find((one) => one.id === id) ?? null),
      );
    },
    listed: async (cursor) =>
      await Promise.resolve({
        cursor: cursor === 0 ? 1 : null,
        files: (pages[cursor] ?? []).map(({ fields, id }) => ({
          fields: { ...fields, deletedAt: null },
          id,
        })),
      }),
  };

  return { workspace, reads };
};

const run = async (workspace: ExportWorkspace) => {
  const told: ExportNews[] = [];
  await exportWorkspace({ kind: "download" }, workspace, (news) => {
    told.push(news);
  });

  return told;
};

const entriesOf = async (zip: Blob) => {
  const entries = await new ZipReader(new BlobReader(zip)).getEntries();
  const texts = new Map<string, string>();

  for (const entry of entries) {
    if (!entry.directory) {
      texts.set(entry.filename, await entry.getData(new TextWriter()));
    }
  }

  return texts satisfies ReadonlyMap<string, string>;
};

describe(exportWorkspace.name, () => {
  it("writes every live file and the files it holds once, filed under its folders, as it tells", async () => {
    const { workspace, reads } = fakeWorkspace();
    const told = await run(workspace);
    const done = told.at(-1);

    if (done?.kind !== "done" || done.zip === null) {
      throw new Error(`the export ended ${JSON.stringify(done)}`);
    }

    assert.deepStrictEqual(done.counts, { filesMissing: 1, files: 3, propertiesLeftOut: 0 });
    assert.deepStrictEqual(told.slice(0, -1), [
      { kind: "listing" },
      { kind: "writing", total: 5, written: 0 },
      { kind: "writing", total: 5, written: 1 },
      { kind: "writing", total: 5, written: 2 },
      { kind: "writing", total: 5, written: 3 },
    ]);
    assert.strictEqual(done.zip.type, "application/zip");
    const entries = await entriesOf(done.zip);
    assert.deepStrictEqual(
      [...entries.keys()].toSorted(),
      [
        "Projects/Q4/Launch plan.md",
        bytesFolderPath(PICTURE, "Image.png"),
        bytesFolderPath(NOTES_FILE, "notes.txt"),
        "Ideas.md",
        "Deck.md",
      ].toSorted(),
    );
    assert.ok((entries.get("Projects/Q4/Launch plan.md") ?? "").includes(`(mention:${IDEAS})`));
    assert.strictEqual(entries.get(bytesFolderPath(NOTES_FILE, "notes.txt")), "plain words");
    assert.deepStrictEqual(Object.fromEntries(reads), {
      [NOTES_FILE]: 1,
      [PICTURE]: 1,
      [REPORT]: 1,
    });
  });

  it("writes a file's attachments in a folder named after it, and a folder's note inside it", async () => {
    const trip = "0195f3a0-5c1e-7000-8000-000000000011";
    const day = "0195f3a0-5c1e-7000-8000-000000000012";

    const held = [
      file(trip, { parentId: PROJECTS, title: "Trip" }),
      file(day, { ownerId: trip, title: "Day one" }),
      file(
        PROJECTS,
        { kind: "folder", title: "Projects" },
        note([paragraph("f1", "What's here.")]),
      ),
    ];

    const workspace: ExportWorkspace = {
      attachments: async (id) => await Promise.resolve(id === trip ? [day] : []),
      blob: async () => await Promise.resolve(null),
      folders: async () =>
        await Promise.resolve([{ id: PROJECTS, parentId: null, title: "Projects" }]),
      file: async (id) => await Promise.resolve(held.find((one) => one.id === id) ?? null),
      listed: async () =>
        await Promise.resolve({
          cursor: null,
          files: held.flatMap(({ fields, id }) =>
            fields.ownerId === null && fields.kind !== "folder" ? [{ fields, id }] : [],
          ),
        }),
    };

    const told = await run(workspace);
    const done = told.at(-1);

    if (done?.kind !== "done" || done.zip === null) {
      throw new Error(`the export ended ${JSON.stringify(done)}`);
    }

    const entries = await entriesOf(done.zip);

    assert.deepStrictEqual([...entries.keys()].toSorted(), [
      "Projects/Projects.md",
      "Projects/Trip.md",
      "Projects/Trip/Day one.md",
    ]);
  });

  it("says it stopped short when the workspace can't be read to the end", async () => {
    const told = await run(fakeWorkspace({ failOn: DECK }).workspace);
    assert.deepStrictEqual(told.at(-1), {
      counts: { filesMissing: 0, files: 2, propertiesLeftOut: 0 },
      kind: "failed",
      message: EXPORT_INTERRUPTED,
    });
  });
});
