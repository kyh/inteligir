import { randomUUID } from "node:crypto";

import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { BLOCK_MAX_BYTES } from "@repo/contract/workspace/workspace-nodes";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import {
  noteFixture,
  paragraph,
  pillParagraph,
} from "@repo/contract/test-support/workspace-files.test-utils";
import { db } from "@repo/db/drizzle-client";
import {
  blob,
  file,
  fileBody,
  fileBlob,
  fileSearch,
  workspaceState,
  purgedFile,
} from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, asc, count, eq, isNull } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { signUpUser, userIdOf } from "../test-support/auth-requests.test-utils.ts";
import {
  createFolder,
  workspaceAs,
  makeAccount,
  personalWorkspace,
  seedBlob,
  seedFile,
  sessionPrincipal,
} from "../test-support/workspace.fixture.ts";
import { pageHeaders, v1Link } from "../test-support/v1-link.test-utils.ts";
import { mintWorkspaceId } from "../workspace/workspace-ids.ts";

const SAVED_AT = 1_700_000_000_000;
const SHA = "a".repeat(64);
const OP_ID = "0190a000-0000-7000-8000-0000000000aa";

const newId = () => mintWorkspaceId(Date.now());

const refusalOf = async (call: Promise<unknown>) => {
  try {
    await call;
  } catch (error) {
    if (isOrpcError(error)) {
      return { code: error.code, data: error.data, defined: error.defined };
    }

    throw error;
  }

  throw new Error("the call wrote what the test expected it to refuse");
};

const codeOf = async (call: Promise<unknown>) => {
  const { code } = await refusalOf(call);

  return code;
};

interface Filing {
  readonly title?: string;
  readonly parentId?: string;
}

const noteOf = (lines: readonly string[], filing: Filing = {}) => {
  const id = newId();

  return {
    blocks: lines.map(
      (text, at) =>
        ({
          block: paragraph(`${id}-${String(at)}`, text),
          section: "note",
        }) satisfies BodyBlock,
    ),
    id,
    parentId: filing.parentId ?? null,
    savedAt: SAVED_AT,
    title: filing.title ?? "",
  };
};

type Workspace = Awaited<ReturnType<typeof personalWorkspace>>["workspace"];

const note = async (workspace: Workspace, lines: readonly string[], filing?: Filing) => {
  const made = noteOf(lines, filing);
  await workspace.files.create(made);

  return made.id;
};

const headOf = async (accountId: string) => {
  const [row] = await db
    .select({ head: workspaceState.head })
    .from(workspaceState)
    .where(eq(workspaceState.accountId, accountId));

  return row?.head ?? 0;
};

const fileCount = async (accountId: string) => {
  const [row] = await db.select({ n: count() }).from(file).where(eq(file.accountId, accountId));

  return row?.n ?? 0;
};

const liveFolders = async (accountId: string) =>
  await db
    .select({ id: file.id, name: file.title, parentId: file.parentId })
    .from(file)
    .where(and(eq(file.accountId, accountId), eq(file.kind, "folder"), isNull(file.deletedAt)))
    .orderBy(asc(file.title));

const propertiesOf = async (workspace: Workspace, id: string) => {
  const { fields } = await workspace.files.row({ id });

  return fields.properties;
};

dbSuite("the workspace's rows that write", () => {
  it("makes a note through /v1/rpc, and reads it back whole", async () => {
    const { cookie } = await signUpUser("workspace-create@example.test");
    const tab = v1Link(pageHeaders(cookie));
    const made = noteOf(["Through the wire."], { title: "Wired" });
    const { file: written } = await tab.workspace.files.create(made);
    assert.partialDeepStrictEqual(written, {
      fields: { kind: "md", title: "Wired" },
      id: made.id,
    });
    assert.deepStrictEqual(await tab.workspace.files.get({ id: made.id }), {
      ...written,
      blocks: made.blocks,
      bodyVersion: 1,
    });

    const [row] = await db
      .select({ accountId: file.accountId })
      .from(file)
      .where(eq(file.id, made.id));

    assert.strictEqual(row?.accountId, await userIdOf(cookie));
  });

  describe("what a screen writes beyond its ops", () => {
    it("answers a file whole in reading order and its row without its body, one in Deleted too, and none it lacks", async () => {
      const { workspace } = await personalWorkspace();
      const made = noteOf(["First line.", "Second line."], { title: "Two lines" });
      const { id } = made;
      await workspace.files.create(made);
      const { blocks, ...row } = await workspace.files.get({ id });
      assert.partialDeepStrictEqual(row, { fields: { kind: "md", title: "Two lines" }, id });
      assert.deepStrictEqual(
        blocks.map(({ block }) => block.id),
        [`${id}-0`, `${id}-1`],
      );
      assert.ok(row.seq > 0);
      assert.deepStrictEqual(await workspace.files.row({ id }), row);

      await workspace.files.delete({ ids: [id] });
      const deleted = await workspace.files.get({ id });
      assert.ok(Number.isFinite(deleted.fields.deletedAt));
      const stranger = newId();
      assert.strictEqual(await codeOf(workspace.files.get({ id: stranger })), "NOT_FOUND");
      assert.strictEqual(await codeOf(workspace.files.row({ id: stranger })), "NOT_FOUND");
    });

    it("copies a note with its text and properties, and a folder with what it holds", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const trips = await createFolder(workspace, "Trips");
      const shelf = await createFolder(workspace, "Shelf");
      const rome = await note(workspace, ["Pasta."], { parentId: trips, title: "Rome" });
      await workspace.files.organize({ ids: [rome], properties: { Status: "Planned" } });

      const { file: copied } = await workspace.files.duplicate({
        id: rome,
        parent: { id: shelf },
        title: "Rome again",
      });

      assert.partialDeepStrictEqual(copied.fields, {
        parentId: shelf,
        properties: { Status: "Planned" },
        title: "Rome again",
      });
      const { blocks } = await workspace.files.get({ id: copied.id });
      assert.ok(JSON.stringify(blocks).includes("Pasta."));

      const { file: tripsCopy } = await workspace.files.duplicate({ id: trips });
      assert.partialDeepStrictEqual(tripsCopy.fields, {
        kind: "folder",
        parentId: null,
        title: "Trips",
      });

      const inside = await db
        .select({ title: file.title })
        .from(file)
        .where(and(eq(file.accountId, accountId), eq(file.parentId, tripsCopy.id)));

      assert.deepStrictEqual(inside, [{ title: "Rome" }]);
      assert.strictEqual(await codeOf(workspace.files.duplicate({ id: newId() })), "NOT_FOUND");
    });

    it("organizes: a folder by its id, a pin and a title", async () => {
      const { workspace } = await personalWorkspace();
      const reading = await createFolder(workspace, "Reading");

      const id = await note(workspace, ["Plans for later."], { title: "Plans" });

      const { files } = await workspace.files.organize({
        ids: [id],
        parent: { id: reading },
        pinned: true,
        title: "Trip",
      });

      assert.strictEqual(files.length, 1);
      assert.partialDeepStrictEqual(files, [
        { parentId: reading, id, pinned: true, title: "Trip" },
      ]);
      assert.partialDeepStrictEqual(await workspace.files.get({ id }), {
        fields: { parentId: reading, title: "Trip" },
      });
    });

    it("refuses an organize naming a file or a folder it lacks, writing none of it", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const id = await note(workspace, ["Kept."], { title: "Kept" });
      const head = await headOf(accountId);

      assert.strictEqual(
        await codeOf(workspace.files.organize({ ids: [id, newId()], pinned: true })),
        "NOT_FOUND",
      );
      assert.strictEqual(
        await codeOf(workspace.files.organize({ ids: [id], parent: { id: newId() } })),
        "NOT_FOUND",
      );
      assert.partialDeepStrictEqual(await workspace.files.get({ id }), {
        fields: { parentId: null, pinnedAt: null },
      });
      assert.strictEqual(await headOf(accountId), head);
    });

    it("deletes and restores files, naming the ids it could not change, and moves none already there", async () => {
      const { workspace } = await personalWorkspace();
      const id = await note(workspace, ["Soon gone."]);
      const nobody = newId();
      assert.deepStrictEqual(await workspace.files.delete({ ids: [id, nobody] }), {
        deleted: [id],
        missing: [nobody],
      });
      const gone = await workspace.files.row({ id });
      assert.deepStrictEqual(await workspace.files.delete({ ids: [id] }), {
        deleted: [id],
        missing: [],
      });
      assert.deepStrictEqual(await workspace.files.row({ id }), gone);

      assert.deepStrictEqual(await workspace.files.restore({ ids: [id, nobody] }), {
        addressHeld: [],
        missing: [nobody],
        restored: [id],
      });
      assert.partialDeepStrictEqual(await workspace.files.row({ id }), {
        fields: { deletedAt: null },
      });
    });

    it("leaves in Deleted a file whose address another file holds now, and says which", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const url = "https://example.com/held";

      const link = (deletedAt: number | null) =>
        noteFixture({ deletedAt, kind: "url", title: "A page", url });

      const first = await seedFile(accountId, { fields: link(SAVED_AT) });
      await seedFile(accountId, { fields: link(null) });
      assert.deepStrictEqual(await workspace.files.restore({ ids: [first.id] }), {
        addressHeld: [first.id],
        missing: [],
        restored: [],
      });
      assert.partialDeepStrictEqual(await workspace.files.row({ id: first.id }), {
        fields: { deletedAt: SAVED_AT },
      });
    });

    it("empties Deleted for good, counts any other id missing, and never makes a purged id again", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const made = noteOf(["Gone."]);
      await workspace.files.create(made);
      const kept = await note(workspace, ["Kept."]);
      await workspace.files.delete({ ids: [made.id] });
      const stranger = newId();

      assert.deepStrictEqual(await workspace.files.purge({ ids: [made.id, kept, stranger] }), {
        missing: [kept, stranger],
        purged: [made.id],
      });
      assert.strictEqual(await codeOf(workspace.files.get({ id: made.id })), "NOT_FOUND");
      assert.strictEqual(await codeOf(workspace.files.row({ id: made.id })), "NOT_FOUND");
      assert.strictEqual(await fileCount(accountId), 1);

      for (const table of [fileBody, fileSearch]) {
        assert.deepStrictEqual(await db.select().from(table).where(eq(table.fileId, made.id)), []);
      }

      assert.deepStrictEqual(
        await db
          .select({ id: purgedFile.id })
          .from(purgedFile)
          .where(eq(purgedFile.accountId, accountId)),
        [{ id: made.id }],
      );
      assert.strictEqual(await codeOf(workspace.files.create(made)), "CONFLICT");
    });

    it("answers a resend by its op id with what the first call answered, and an id made twice without one as a conflict", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const made = noteOf(["Once."]);
      const first = await workspace.files.create({ ...made, opId: OP_ID });
      assert.deepStrictEqual(await workspace.files.create({ ...made, opId: OP_ID }), first);
      assert.strictEqual(await codeOf(workspace.files.create(made)), "CONFLICT");
      assert.strictEqual(await fileCount(accountId), 1);
      assert.strictEqual(await headOf(accountId), first.file.seq);
    });

    it("keeps thousands of blocks as a new file's body, in reading order", async () => {
      const { workspace } = await personalWorkspace();
      const made = noteOf(Array.from({ length: 2000 }, (_, at) => `line ${String(at)}`));
      await workspace.files.create(made);
      const { blocks } = await workspace.files.get({ id: made.id });
      assert.deepStrictEqual(
        blocks.map(({ block }) => block.id),
        made.blocks.map(({ block }) => block.id),
      );
    });

    it("lands a pill showing what its source gives, whatever display the call sent", async () => {
      const { workspace } = await personalWorkspace();
      const made = noteOf([]);
      const sum = pillParagraph(`${made.id}-sum`, "2+2", "5");

      const { file: written } = await workspace.files.create({
        ...made,
        blocks: [{ block: sum, section: "note" }],
      });

      assert.strictEqual(written.card.preview, "4");
      const { blocks } = await workspace.files.get({ id: made.id });
      assert.deepStrictEqual(blocks, [
        { block: pillParagraph(sum.id, "2+2", "4"), section: "note" },
      ]);
    });

    it("refuses a body past what one holds as too large, writing none of it", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const line = "x".repeat(BLOCK_MAX_BYTES - 1024);
      const made = noteOf(Array.from({ length: 5 }, () => line));
      assert.strictEqual(await codeOf(workspace.files.create(made)), "PAYLOAD_TOO_LARGE");
      assert.strictEqual(await fileCount(accountId), 0);
      assert.strictEqual(await headOf(accountId), 0);
    });
  });

  describe("folders", () => {
    it("makes folders as files, refusing a parent gone or a note", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const travel = await createFolder(workspace, "Travel");
      const rome = await createFolder(workspace, "Rome", { parentId: travel });
      const shelf = await createFolder(workspace, "Shelf", { parentId: travel });
      const inShelf = await note(workspace, ["Read."], { parentId: shelf });

      assert.partialDeepStrictEqual(await workspace.files.row({ id: rome }), {
        fields: { kind: "folder", parentId: travel, title: "Rome" },
      });
      assert.partialDeepStrictEqual(await workspace.files.row({ id: inShelf }), {
        fields: { kind: "md", parentId: shelf },
      });
      assert.partialDeepStrictEqual(
        await refusalOf(createFolder(workspace, "Lost", { parentId: newId() })),
        { code: "NOT_FOUND", defined: true },
      );
      assert.partialDeepStrictEqual(
        await refusalOf(createFolder(workspace, "Under a note", { parentId: inShelf })),
        { code: "CONFLICT", defined: true },
      );
      const folders = await liveFolders(accountId);
      assert.strictEqual(folders.length, 3);
      assert.partialDeepStrictEqual(folders, [
        { name: "Rome" },
        { name: "Shelf" },
        { name: "Travel" },
      ]);
    });

    it("refuses moving a folder under itself or below, and a file under anything but a folder", async () => {
      const { workspace } = await personalWorkspace();
      const top = await createFolder(workspace, "Top");
      const under = await createFolder(workspace, "Under", { parentId: top });
      const idea = await note(workspace, ["Idea."]);
      const link = await workspace.files.saveLink({ url: "https://example.com/held" });

      assert.partialDeepStrictEqual(
        await refusalOf(workspace.files.organize({ ids: [top], parent: { id: under } })),
        { code: "CONFLICT", defined: true },
      );
      assert.partialDeepStrictEqual(
        await refusalOf(workspace.files.organize({ ids: [top], parent: { id: top } })),
        { code: "CONFLICT", defined: true },
      );
      assert.partialDeepStrictEqual(
        await refusalOf(workspace.files.organize({ ids: [idea], parent: { id: link.file.id } })),
        { code: "CONFLICT", defined: true },
      );
      assert.partialDeepStrictEqual(
        await refusalOf(workspace.files.organize({ ids: [link.file.id], parent: { id: idea } })),
        { code: "CONFLICT", defined: true },
      );
      assert.partialDeepStrictEqual(
        await workspace.files.organize({ ids: [under], parent: null }),
        {
          files: [{ id: under, parentId: null }],
        },
      );
    });

    it("deletes the folders under a folder it deletes, and lists what they held at the top", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const travel = await createFolder(workspace, "Travel");
      const rome = await createFolder(workspace, "Rome", { parentId: travel });
      const shelf = await createFolder(workspace, "Shelf", { parentId: travel });
      const kept = await note(workspace, ["Kept."], { parentId: rome });

      const deleted = await workspace.files.delete({ ids: [travel] });
      assert.deepStrictEqual(deleted.deleted.toSorted(), [travel, rome, shelf].toSorted());
      assert.deepStrictEqual(await liveFolders(accountId), []);
      assert.partialDeepStrictEqual(await workspace.files.row({ id: kept }), {
        fields: { deletedAt: null, parentId: rome },
      });

      const top = await workspace.listing.children({ parentId: null });
      assert.deepStrictEqual(
        top.children.map(({ id }) => id),
        [kept],
      );
      const binned = await workspace.listing.page({ limit: 10, scope: { kind: "deleted" } });
      assert.deepStrictEqual(
        binned.files.map(({ id }) => id).toSorted(),
        [travel, rome, shelf].toSorted(),
      );
    });

    it("files files into a folder by its path, making what is missing, and by its id", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const one = await note(workspace, ["One."]);
      const two = await note(workspace, ["Two."]);

      const filed = await workspace.files.organize({
        ids: [one, two],
        parent: { path: "Projects/Garden" },
        pinned: true,
      });

      const [garden, projects] = await liveFolders(accountId);
      assert.partialDeepStrictEqual(projects, { name: "Projects", parentId: null });
      assert.partialDeepStrictEqual(garden, { name: "Garden", parentId: projects?.id });
      assert.strictEqual(filed.files.length, 2);
      assert.partialDeepStrictEqual(filed.files, [
        { parentId: garden?.id, id: one, pinned: true },
        { parentId: garden?.id, id: two, pinned: true },
      ]);

      await workspace.files.organize({ ids: [one], parent: { path: "projects/GARDEN" } });
      const folders = await liveFolders(accountId);
      assert.strictEqual(folders.length, 2);

      const moved = await workspace.files.organize({
        ids: [one],
        parent: { id: projects?.id ?? "" },
        title: "One, renamed",
      });

      assert.strictEqual(moved.files.length, 1);
      assert.partialDeepStrictEqual(moved.files, [
        { parentId: projects?.id, pinned: true, title: "One, renamed" },
      ]);
    });

    it("makes a note from markdown, filed by a path it makes, landing once under its op id", async () => {
      const { accountId, workspace } = await personalWorkspace();

      const input = {
        markdown: "# Plan\n\nWater the **garden**.",
        opId: OP_ID,
        parent: { path: "Journal" },
        title: "Plan",
      };

      const { file: made } = await workspace.files.createNote(input);
      assert.partialDeepStrictEqual(made.fields, { kind: "md", title: "Plan" });
      const [journal] = await liveFolders(accountId);
      assert.strictEqual(made.fields.parentId, journal?.id);
      const { blocks } = await workspace.files.get({ id: made.id });
      assert.deepStrictEqual(
        blocks.map(({ section }) => section),
        ["note", "note"],
      );
      assert.deepStrictEqual(await workspace.files.createNote(input), { file: made });
      assert.strictEqual(await fileCount(accountId), 2);
    });

    it("takes a path's names trimmed, and refuses one no folder can hold", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const id = await note(workspace, ["Short."]);

      for (const path of [`Work/${"x".repeat(256)}`, " / "]) {
        assert.strictEqual(
          await codeOf(workspace.files.organize({ ids: [id], parent: { path } })),
          "BAD_REQUEST",
        );
      }

      const { files } = await workspace.files.organize({
        ids: [id],
        parent: { path: " Work / Reading " },
      });

      const folders = await liveFolders(accountId);
      assert.deepStrictEqual(
        folders.map(({ name }) => name),
        ["Reading", "Work"],
      );
      assert.strictEqual(files[0]?.parentId, folders[0]?.id);
    });
  });

  describe("properties", () => {
    it("lands each property only over the value it was read at, and writes nothing of a stale write", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const id = await note(workspace, ["A line."]);

      const draft = await workspace.write({
        fileId: id,
        ops: [{ key: "status", op: "property", value: "draft" }],
      });

      const done = await workspace.write({
        fileId: id,
        ops: [{ base: "draft", key: "status", op: "property", value: "done" }],
      });

      assert.strictEqual(done.file.seq, draft.file.seq + 1);

      assert.strictEqual(
        await codeOf(
          workspace.write({
            fileId: id,
            ops: [
              { key: "rating", op: "property", value: 5 },
              { base: "draft", key: "status", op: "property", value: "a lost edit" },
            ],
          }),
        ),
        "CONFLICT",
      );
      assert.strictEqual(await headOf(accountId), done.file.seq);
      assert.deepStrictEqual(await propertiesOf(workspace, id), { status: "done" });
      assert.strictEqual(
        await codeOf(
          workspace.write({ fileId: newId(), ops: [{ key: "a", op: "property", value: 1 }] }),
        ),
        "NOT_FOUND",
      );
    });

    it("merges two writers' edits to different properties with no conflict", async () => {
      const { workspace } = await personalWorkspace();
      const id = await note(workspace, ["A line."]);

      for (const [key, value] of Object.entries({
        rating: "From the phone",
        status: "From the laptop",
      })) {
        await workspace.write({ fileId: id, ops: [{ key, op: "property", value }] });
      }

      assert.deepStrictEqual(await propertiesOf(workspace, id), {
        rating: "From the phone",
        status: "From the laptop",
      });
    });

    it("refuses a property past the file's caps as too large, writing none of it", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const id = await note(workspace, ["A line."]);

      const { file: held } = await workspace.write({
        fileId: id,
        ops: [{ key: "notes", op: "property", value: "x".repeat(200 * 1024) }],
      });

      assert.strictEqual(
        await codeOf(
          workspace.write({
            fileId: id,
            ops: [{ key: "more", op: "property", value: "y".repeat(100 * 1024) }],
          }),
        ),
        "PAYLOAD_TOO_LARGE",
      );
      assert.strictEqual(await headOf(accountId), held.seq);
    });
  });

  describe("files", () => {
    it("refuses a blob whose bytes were never uploaded, and lands it once they are", async () => {
      const { accountId, workspace } = await personalWorkspace();

      const input = {
        parentId: null,
        id: newId(),
        name: "photo.png",
        savedAt: SAVED_AT,
        sha: SHA,
      };

      assert.deepStrictEqual(await refusalOf(workspace.files.upload(input)), {
        code: "BLOB_MISSING",
        data: { shas: [SHA] },
        defined: true,
      });
      await seedBlob(accountId, SHA, { mime: "image/png" });
      assert.partialDeepStrictEqual(await workspace.files.upload(input), {
        file: {
          fields: { kind: "image", originalName: "photo.png", originalSha: SHA },
          id: input.id,
        },
      });
      assert.deepStrictEqual(
        await db
          .select({ fileId: fileBlob.fileId })
          .from(fileBlob)
          .where(eq(fileBlob.accountId, accountId)),
        [{ fileId: input.id }],
      );
    });

    it("keeps the words a blob was saved with as its note", async () => {
      const { accountId, workspace } = await personalWorkspace();
      await seedBlob(accountId, SHA, { mime: "image/png" });

      const { file: made } = await workspace.files.upload({
        parentId: null,
        id: newId(),
        name: "screenshot.png",
        note: "The pricing table, before the change.",
        savedAt: SAVED_AT,
        sha: SHA,
      });

      const { blocks } = await workspace.files.get({ id: made.id });
      assert.deepStrictEqual(
        blocks.map(({ block, section }) => ({ children: block.children, section })),
        [{ children: [{ text: "The pricing table, before the change." }], section: "note" }],
      );
    });

    it("refuses a body embedding a blob the workspace does not hold", async () => {
      const { accountId, workspace } = await personalWorkspace();

      const picture: BodyBlock = {
        block: { children: [{ text: "" }], id: "img1", sha: SHA, type: "img" },
        section: "note",
      };

      const made = { ...noteOf(["A picture."]), blocks: [picture] };
      assert.deepStrictEqual(await refusalOf(workspace.files.create(made)), {
        code: "BLOB_MISSING",
        data: { shas: [SHA] },
        defined: true,
      });
      await seedBlob(accountId, SHA);
      await workspace.files.create(made);
      assert.deepStrictEqual(
        await db
          .select({ fileId: fileBlob.fileId })
          .from(fileBlob)
          .where(eq(fileBlob.accountId, accountId)),
        [{ fileId: made.id }],
      );
    });

    it("touches the files a file named as it is purged, so they wait a day for another name", async () => {
      const { accountId, workspace } = await personalWorkspace();
      await seedBlob(accountId, SHA, { touchedAt: 1 });
      const id = newId();
      await workspace.files.upload({
        parentId: null,
        id,
        name: "photo.png",
        savedAt: SAVED_AT,
        sha: SHA,
      });
      await workspace.files.delete({ ids: [id] });
      const before = Date.now();
      await workspace.files.purge({ ids: [id] });
      assert.deepStrictEqual(
        await db
          .select({ fileId: fileBlob.fileId })
          .from(fileBlob)
          .where(eq(fileBlob.accountId, accountId)),
        [],
      );

      const [held] = await db
        .select({ touchedAt: blob.touchedAt })
        .from(blob)
        .where(eq(blob.accountId, accountId));

      assert.ok((held?.touchedAt ?? 0) >= before);
    });
  });

  describe("who may write", () => {
    it("never reads or changes another account's files", async () => {
      const { accountId, workspace: mine } = await personalWorkspace();
      const theirs = workspaceAs(sessionPrincipal(await makeAccount()));
      const id = await note(mine, ["Mine alone."], { title: "Mine" });
      const row = await mine.files.row({ id });

      assert.strictEqual(await codeOf(theirs.files.get({ id })), "NOT_FOUND");
      assert.strictEqual(await codeOf(theirs.files.row({ id })), "NOT_FOUND");
      assert.strictEqual(
        await codeOf(theirs.files.organize({ ids: [id], pinned: true })),
        "NOT_FOUND",
      );
      assert.strictEqual(
        await codeOf(theirs.write({ fileId: id, ops: [{ key: "a", op: "property", value: 1 }] })),
        "NOT_FOUND",
      );
      assert.deepStrictEqual(await theirs.files.delete({ ids: [id] }), {
        deleted: [],
        missing: [id],
      });
      assert.deepStrictEqual(await theirs.files.purge({ ids: [id] }), {
        missing: [id],
        purged: [],
      });
      assert.deepStrictEqual(await mine.files.row({ id }), row);
      assert.strictEqual(await fileCount(accountId), 1);
    });

    it("refuses every write to a grant that only reads, and reads for it", async () => {
      const accountId = await makeAccount();
      const held = await seedFile(accountId, { fields: noteFixture({ title: "Held" }) });

      const grant = (scopes: ("workspace" | "workspace:read")[]) =>
        workspaceAs({
          accountId,
          actor: {
            clientId: "https://client.example/metadata.json",
            clientName: "An assistant",
            grantId: randomUUID(),
            kind: "assistant",
            scopes,
          },
        });

      const reader = grant(["workspace:read"]);
      assert.partialDeepStrictEqual(await reader.files.row({ id: held.id }), { id: held.id });
      assert.partialDeepStrictEqual(await refusalOf(reader.files.create(noteOf(["No."]))), {
        code: "FORBIDDEN",
        defined: false,
      });
      assert.partialDeepStrictEqual(await refusalOf(reader.files.delete({ ids: [held.id] })), {
        code: "FORBIDDEN",
      });
      assert.strictEqual(await fileCount(accountId), 1);

      await grant(["workspace", "workspace:read"]).files.delete({ ids: [held.id] });
      const { fields } = await reader.files.row({ id: held.id });
      assert.ok(Number.isFinite(fields.deletedAt));
    });
  });
});
