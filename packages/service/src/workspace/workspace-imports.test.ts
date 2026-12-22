import { randomUUID } from "node:crypto";

import { blankFileFields, importedFields } from "@repo/contract/workspace/file-makes";
import { BULK_FILES_MAX } from "@repo/contract/workspace/workspace-wire";
import { paragraph, pillParagraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { db } from "@repo/db/drizzle-client";
import { changeSet, file, fileLink, job } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { importPlannedDoc, openPlan, planImport } from "@repo/editor/headless/codec/import-plan";
import type { ImportEntry } from "@repo/editor/headless/codec/import-plan";
import { and, asc, count, eq, isNull, ne } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";

import { env } from "../env.ts";
import {
  workspaceAs,
  makeAccount,
  personalWorkspace,
  seedBlob,
  sessionPrincipal,
} from "../test-support/workspace.fixture.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";
import { notSettling } from "../test-support/settling-jobs.test-utils.ts";

type Workspace = Awaited<ReturnType<typeof personalWorkspace>>["workspace"];

type ImportedFile = Parameters<Workspace["imports"]["write"]>[0]["files"][number];

const SHA = "d".repeat(64);
const ORIGINAL = "e".repeat(64);
const LOOSE = "f".repeat(64);

const newId = () => mintWorkspaceId(Date.now());

const fieldsOf = (title: string, url: string | null = null) =>
  importedFields({ ...blankFileFields(Date.UTC(2026, 9, 1)), title, url });

const note = (
  title: string,
  more: { readonly folder?: string; readonly url?: string; readonly id?: string } = {},
) => ({
  blocks: [{ block: paragraph(randomUUID(), `${title}'s words.`), section: "note" as const }],
  cover: null,
  fields: fieldsOf(title, more.url ?? null),
  folder: more.folder ?? null,
  id: more.id ?? newId(),
  kind: "new" as const,
});

const titles = async (accountId: string) => {
  const rows = await db
    .select({ title: file.title })
    .from(file)
    .where(and(eq(file.accountId, accountId), isNull(file.deletedAt), ne(file.kind, "folder")))
    .orderBy(asc(file.title));

  return rows.map((row) => row.title);
};

const write = async (workspace: Workspace, files: readonly ImportedFile[]) =>
  await workspace.imports.write({ files: [...files] });

dbSuite("an import", () => {
  describe("how its notes stand", () => {
    it("answers a note the workspace holds by its id or its address, one in Deleted, and one new", async () => {
      const { workspace } = await personalWorkspace();
      const held = note("Held");
      const deleted = note("Deleted");
      await write(workspace, [held, deleted, note("Linked", { url: "https://a.example/page" })]);
      await workspace.files.delete({ ids: [deleted.id] });
      const fresh = newId();

      const { notes } = await workspace.imports.settle({
        notes: [
          { id: held.id, url: null },
          { id: deleted.id, url: null },
          { id: fresh, url: "https://a.example/page?utm_source=x" },
          { id: newId(), url: null },
        ],
      });

      assert.deepStrictEqual(notes.slice(0, 2), [
        { id: held.id, status: "held" },
        { id: deleted.id, status: "deleted" },
      ]);
      assert.partialDeepStrictEqual(notes[2], { status: "held" });
      assert.notStrictEqual(notes[2]?.id, fresh);
      assert.partialDeepStrictEqual(notes[3], { status: "new" });
    });

    it("gives a note whose id a purged file kept a fresh one", async () => {
      const { workspace } = await personalWorkspace();
      const gone = note("Gone");
      await write(workspace, [gone]);
      await workspace.files.delete({ ids: [gone.id] });
      await workspace.files.purge({ ids: [gone.id] });
      const { notes } = await workspace.imports.settle({ notes: [{ id: gone.id, url: null }] });
      assert.strictEqual(notes[0]?.status, "new");
      assert.notStrictEqual(notes[0]?.id, gone.id);
    });
  });

  describe("a batch", () => {
    it("lands every file it adds, keeping no change set, in the folders its paths name", async () => {
      const { accountId, workspace } = await personalWorkspace();

      for (const title of ["Alpha", "Beta"]) {
        await write(workspace, [note(title, { folder: "Projects/Specs" })]);
      }

      assert.deepStrictEqual(await titles(accountId), ["Alpha", "Beta"]);
      assert.deepStrictEqual(
        await db.select().from(changeSet).where(eq(changeSet.accountId, accountId)),
        [],
      );

      const folders = await db
        .select({ name: file.title })
        .from(file)
        .where(and(eq(file.accountId, accountId), eq(file.kind, "folder")))
        .orderBy(asc(file.title));

      assert.deepStrictEqual(
        folders.map((row) => row.name),
        ["Projects", "Specs"],
      );
    });

    it("lands a folder's note as its folder, or as the note of a folder it holds by that name", async () => {
      const { accountId, workspace } = await personalWorkspace();

      const folderNote = (title: string, folder: string | null = null) => {
        const made = note(title);

        return { ...made, fields: { ...made.fields, kind: "folder" as const }, folder };
      };

      await write(workspace, [note("Rome", { folder: "Trips" })]);

      assert.deepStrictEqual(await write(workspace, [folderNote("Trips"), folderNote("Work")]), {
        added: 2,
        alreadySaved: 0,
        unreadable: 0,
      });
      assert.deepStrictEqual(await write(workspace, [folderNote("Trips")]), {
        added: 0,
        alreadySaved: 1,
        unreadable: 0,
      });

      const folders = await db
        .select({ title: file.title, words: file.card })
        .from(file)
        .where(and(eq(file.accountId, accountId), eq(file.kind, "folder")))
        .orderBy(asc(file.title));

      assert.deepStrictEqual(
        folders.map((row) => [row.title, row.words.words > 0]),
        [
          ["Trips", true],
          ["Work", true],
        ],
      );
    });

    it("asks for the page of each link it lands unread, and kicks the drain that reads it", async () => {
      const accountId = await makeAccount();
      const kickJobs = mock.fn();
      const workspace = workspaceAs(sessionPrincipal(accountId), kickJobs);

      const link = {
        ...note("A page"),
        cover: "https://a.example/cover.png",
        fields: {
          ...fieldsOf("A page", "https://a.example/page"),
          reading: { at: null, state: "pending" as const },
        },
      };

      await write(workspace, [link, note("A note")]);
      assert.deepStrictEqual(
        kickJobs.mock.calls.map((call) => call.arguments),
        [[accountId]],
      );
      assert.deepStrictEqual(
        await db
          .select({ id: job.id, payload: job.payload })
          .from(job)
          .where(and(eq(job.accountId, accountId), notSettling)),
        [
          {
            id: `fill:${link.id}`,
            payload: { coverHint: link.cover, fileId: link.id, url: "https://a.example/page" },
          },
        ],
      );
    });

    it("counts a file it holds by id or address, and brings one back from Deleted", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const held = note("Held", { url: "https://a.example/held" });
      const deleted = note("Deleted");
      await write(workspace, [held, deleted]);
      await workspace.files.delete({ ids: [deleted.id] });
      assert.deepStrictEqual(
        await write(workspace, [
          held,
          note("Same page", { url: "https://a.example/held" }),
          { id: deleted.id, kind: "restore" },
        ]),
        { added: 1, alreadySaved: 2, unreadable: 0 },
      );
      assert.deepStrictEqual(await titles(accountId), ["Deleted", "Held"]);
    });

    it("lands a pill showing what its source gives, whatever display the batch sent", async () => {
      const { workspace } = await personalWorkspace();
      const sum = pillParagraph(randomUUID(), "2+2", "5");
      const made = { ...note("Sums"), blocks: [{ block: sum, section: "note" as const }] };
      await write(workspace, [made]);
      assert.partialDeepStrictEqual(await workspace.files.get({ id: made.id }), {
        blocks: [{ block: pillParagraph(sum.id, "2+2", "4"), section: "note" }],
        card: { preview: "4" },
      });
    });

    it("counts a file a rule refuses as unreadable, and lands the rest", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const refused = note("Refused");
      assert.deepStrictEqual(
        await write(workspace, [
          { ...refused, fields: { ...refused.fields, coverSha: SHA } },
          note("Kept"),
        ]),
        { added: 1, alreadySaved: 0, unreadable: 1 },
      );
      assert.deepStrictEqual(await titles(accountId), ["Kept"]);
    });

    it("counts a file of a kind it holds nothing to be as unreadable, and lands the rest", async () => {
      const { accountId, workspace } = await personalWorkspace();

      const of = (kind: "image" | "url" | "pdf" | "video") => {
        const made = note(kind);

        return { ...made, fields: { ...made.fields, kind } };
      };

      assert.deepStrictEqual(
        await write(workspace, [of("image"), of("url"), of("pdf"), of("video"), note("Kept")]),
        { added: 1, alreadySaved: 0, unreadable: 4 },
      );
      assert.deepStrictEqual(await titles(accountId), ["Kept"]);
    });

    it("refuses the whole batch once the workspace is full, writing none of it", async () => {
      const { accountId, workspace } = await personalWorkspace();
      await write(workspace, [note("Before")]);
      await seedBlob(accountId, SHA, { bytes: env.WORKSPACE_STORAGE_CAP_BYTES - 4096 });
      const long = note("Long");
      await assert.rejects(
        write(workspace, [
          note("Small"),
          {
            ...long,
            blocks: [{ block: paragraph("long", "y".repeat(8 * 1024)), section: "note" }],
          },
        ]),
        { code: "QUOTA" },
      );
      assert.deepStrictEqual(await titles(accountId), ["Before"]);
    });
  });

  it("answers which of its files a live file names, and which one holds as its own original", async () => {
    const { accountId, workspace } = await personalWorkspace();

    for (const sha of [SHA, ORIGINAL, LOOSE]) {
      await seedBlob(accountId, sha);
    }

    const covered = note("Covered");
    await write(workspace, [
      { ...covered, fields: { ...covered.fields, coverSha: SHA } },
      {
        ...note("picture"),
        blocks: [],
        fields: {
          ...fieldsOf("picture"),
          kind: "image",
          originalName: "picture.png",
          originalSha: ORIGINAL,
        },
      },
    ]);
    const answer = await workspace.imports.named({ shas: [SHA, ORIGINAL, LOOSE] });
    assert.deepStrictEqual(new Set(answer.named), new Set([SHA, ORIGINAL]));
    assert.deepStrictEqual(answer.originals, [ORIGINAL]);
  });

  it(
    "lands a folder of 1,000 markdown notes read by the editor's codec, and writes none twice",
    { timeout: 120_000 },
    async () => {
      const { accountId, workspace } = await personalWorkspace();

      const entries: ImportEntry[] = Array.from({ length: 1000 }, (_, at) => ({
        kind: "doc",
        path: `Vault/Area ${String(at % 10)}/Note ${String(at)}.md`,
        text: [
          "---",
          "tags: [imported]",
          "---",
          `# Note ${String(at)}`,
          "",
          at === 0 ? "The first note." : `Follows [[Note ${String(at - 1)}]].`,
          "",
          "- a point",
          "- another point",
          "",
        ].join("\n"),
      }));

      const texts = new Map(
        entries.map((entry) => [entry.path, entry.kind === "doc" ? entry.text : ""]),
      );

      const plan = planImport(entries, { newFileId: () => newId() });

      const settle = async () => {
        const settled = [];

        for (let at = 0; at < plan.docs.length; at += BULK_FILES_MAX) {
          const docs = plan.docs.slice(at, at + BULK_FILES_MAX);

          const { notes } = await workspace.imports.settle({
            notes: docs.map((doc) => ({ id: doc.fileId, url: doc.url })),
          });

          settled.push(...notes);
        }

        return settled;
      };

      const statuses = await settle();
      assert.strictEqual(
        statuses.every(({ status }) => status === "new"),
        true,
      );
      const reader = openPlan(plan);

      const files = plan.docs.map((doc) => {
        const read = importPlannedDoc(reader, doc, texts.get(doc.path) ?? "", {
          newBlockId: () => randomUUID(),
          now: Date.now(),
        });

        if (!read.ok) {
          throw new Error(`${doc.path} could not be read`);
        }

        return {
          blocks: [...read.read.file.blocks],
          cover: null,
          fields: read.read.file.fields,
          folder: doc.path.split("/").slice(0, -1).join("/"),
          id: doc.fileId,
          kind: "new",
        } satisfies ImportedFile;
      });

      const counts = { added: 0, alreadySaved: 0, unreadable: 0 };

      for (let at = 0; at < files.length; at += BULK_FILES_MAX) {
        const counted = await write(workspace, files.slice(at, at + BULK_FILES_MAX));
        counts.added += counted.added;
        counts.alreadySaved += counted.alreadySaved;
        counts.unreadable += counted.unreadable;
      }

      assert.deepStrictEqual(counts, { added: 1000, alreadySaved: 0, unreadable: 0 });

      const [held] = await db
        .select({ n: count() })
        .from(file)
        .where(and(eq(file.accountId, accountId), ne(file.kind, "folder")));

      assert.strictEqual(held?.n, 1000);

      const [links] = await db
        .select({ n: count() })
        .from(fileLink)
        .where(eq(fileLink.accountId, accountId));

      assert.strictEqual(links?.n, 999);

      const folders = await db
        .select()
        .from(file)
        .where(and(eq(file.accountId, accountId), eq(file.kind, "folder")));

      assert.strictEqual(folders.length, 11);

      const again = await settle();
      assert.strictEqual(
        again.every(({ status }) => status === "held"),
        true,
      );
      const [first] = files;

      if (first === undefined) {
        throw new Error("no file read");
      }

      assert.deepStrictEqual(await write(workspace, [first]), {
        added: 0,
        alreadySaved: 1,
        unreadable: 0,
      });
    },
  );
});
