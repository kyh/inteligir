import { randomUUID } from "node:crypto";

import type { BodyBlock } from "@repo/contract/workspace/derive-item";
import { BLOCK_MAX_BYTES } from "@repo/contract/workspace/workspace-nodes";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import {
  noteFixture,
  paragraph,
  pillParagraph,
} from "@repo/contract/test-support/workspace-items.test-utils";
import { db } from "@repo/db/drizzle-client";
import {
  blob,
  item,
  itemBody,
  itemBlob,
  itemSearch,
  workspaceState,
  purgedItem,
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
  seedItem,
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

  throw new Error("the call landed what the test expected it to refuse");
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
  await workspace.items.create(made);

  return made.id;
};

const headOf = async (accountId: string) => {
  const [row] = await db
    .select({ head: workspaceState.head })
    .from(workspaceState)
    .where(eq(workspaceState.accountId, accountId));

  return row?.head ?? 0;
};

const itemCount = async (accountId: string) => {
  const [row] = await db.select({ n: count() }).from(item).where(eq(item.accountId, accountId));

  return row?.n ?? 0;
};

const liveFolders = async (accountId: string) =>
  await db
    .select({ id: item.id, name: item.title, parentId: item.parentId })
    .from(item)
    .where(and(eq(item.accountId, accountId), eq(item.kind, "folder"), isNull(item.deletedAt)))
    .orderBy(asc(item.title));

const propertiesOf = async (workspace: Workspace, id: string) => {
  const { fields } = await workspace.items.row({ id });

  return fields.properties;
};

dbSuite("the workspace's rows that write", () => {
  it("makes a note through /v1/rpc, and reads it back whole", async () => {
    const { cookie } = await signUpUser("workspace-create@example.test");
    const tab = v1Link(pageHeaders(cookie));
    const made = noteOf(["Through the wire."], { title: "Wired" });
    const { item: landed } = await tab.workspace.items.create(made);
    assert.partialDeepStrictEqual(landed, {
      fields: { kind: "note", title: "Wired" },
      id: made.id,
    });
    assert.deepStrictEqual(await tab.workspace.items.get({ id: made.id }), {
      ...landed,
      blocks: made.blocks,
      bodyVersion: 1,
    });

    const [row] = await db
      .select({ accountId: item.accountId })
      .from(item)
      .where(eq(item.id, made.id));

    assert.strictEqual(row?.accountId, await userIdOf(cookie));
  });

  describe("what a screen writes beyond its ops", () => {
    it("answers an item whole in reading order and its row without its body, one in Deleted too, and none it lacks", async () => {
      const { workspace } = await personalWorkspace();
      const made = noteOf(["First line.", "Second line."], { title: "Two lines" });
      const { id } = made;
      await workspace.items.create(made);
      const { blocks, ...row } = await workspace.items.get({ id });
      assert.partialDeepStrictEqual(row, { fields: { kind: "note", title: "Two lines" }, id });
      assert.deepStrictEqual(
        blocks.map(({ block }) => block.id),
        [`${id}-0`, `${id}-1`],
      );
      assert.ok(row.seq > 0);
      assert.deepStrictEqual(await workspace.items.row({ id }), row);

      await workspace.items.delete({ ids: [id] });
      const deleted = await workspace.items.get({ id });
      assert.ok(Number.isFinite(deleted.fields.deletedAt));
      const stranger = newId();
      assert.strictEqual(await codeOf(workspace.items.get({ id: stranger })), "NOT_FOUND");
      assert.strictEqual(await codeOf(workspace.items.row({ id: stranger })), "NOT_FOUND");
    });

    it("organizes: a folder by its id, a pin and a title", async () => {
      const { workspace } = await personalWorkspace();
      const reading = await createFolder(workspace, "Reading");

      const id = await note(workspace, ["Plans for later."], { title: "Plans" });

      const { items } = await workspace.items.organize({
        ids: [id],
        parent: { id: reading },
        pinned: true,
        title: "Trip",
      });

      assert.strictEqual(items.length, 1);
      assert.partialDeepStrictEqual(items, [
        { parentId: reading, id, pinned: true, title: "Trip" },
      ]);
      assert.partialDeepStrictEqual(await workspace.items.get({ id }), {
        fields: { parentId: reading, title: "Trip" },
      });
    });

    it("refuses an organize naming an item or a folder it lacks, landing none of it", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const id = await note(workspace, ["Kept."], { title: "Kept" });
      const head = await headOf(accountId);

      assert.strictEqual(
        await codeOf(workspace.items.organize({ ids: [id, newId()], pinned: true })),
        "NOT_FOUND",
      );
      assert.strictEqual(
        await codeOf(workspace.items.organize({ ids: [id], parent: { id: newId() } })),
        "NOT_FOUND",
      );
      assert.partialDeepStrictEqual(await workspace.items.get({ id }), {
        fields: { parentId: null, pinnedAt: null },
      });
      assert.strictEqual(await headOf(accountId), head);
    });

    it("deletes and restores items, naming the ids it could not change, and moves none already there", async () => {
      const { workspace } = await personalWorkspace();
      const id = await note(workspace, ["Soon gone."]);
      const nobody = newId();
      assert.deepStrictEqual(await workspace.items.delete({ ids: [id, nobody] }), {
        deleted: [id],
        missing: [nobody],
      });
      const gone = await workspace.items.row({ id });
      assert.deepStrictEqual(await workspace.items.delete({ ids: [id] }), {
        deleted: [id],
        missing: [],
      });
      assert.deepStrictEqual(await workspace.items.row({ id }), gone);

      assert.deepStrictEqual(await workspace.items.restore({ ids: [id, nobody] }), {
        addressHeld: [],
        missing: [nobody],
        restored: [id],
      });
      assert.partialDeepStrictEqual(await workspace.items.row({ id }), {
        fields: { deletedAt: null },
      });
    });

    it("leaves in Deleted an item whose address another item holds now, and says which", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const url = "https://example.com/held";

      const link = (deletedAt: number | null) =>
        noteFixture({ deletedAt, kind: "link", title: "A page", url });

      const first = await seedItem(accountId, { fields: link(SAVED_AT) });
      await seedItem(accountId, { fields: link(null) });
      assert.deepStrictEqual(await workspace.items.restore({ ids: [first.id] }), {
        addressHeld: [first.id],
        missing: [],
        restored: [],
      });
      assert.partialDeepStrictEqual(await workspace.items.row({ id: first.id }), {
        fields: { deletedAt: SAVED_AT },
      });
    });

    it("empties Deleted for good, counts any other id missing, and never makes a purged id again", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const made = noteOf(["Gone."]);
      await workspace.items.create(made);
      const kept = await note(workspace, ["Kept."]);
      await workspace.items.delete({ ids: [made.id] });
      const stranger = newId();

      assert.deepStrictEqual(await workspace.items.purge({ ids: [made.id, kept, stranger] }), {
        missing: [kept, stranger],
        purged: [made.id],
      });
      assert.strictEqual(await codeOf(workspace.items.get({ id: made.id })), "NOT_FOUND");
      assert.strictEqual(await codeOf(workspace.items.row({ id: made.id })), "NOT_FOUND");
      assert.strictEqual(await itemCount(accountId), 1);

      for (const table of [itemBody, itemSearch]) {
        assert.deepStrictEqual(await db.select().from(table).where(eq(table.itemId, made.id)), []);
      }

      assert.deepStrictEqual(
        await db
          .select({ id: purgedItem.id })
          .from(purgedItem)
          .where(eq(purgedItem.accountId, accountId)),
        [{ id: made.id }],
      );
      assert.strictEqual(await codeOf(workspace.items.create(made)), "CONFLICT");
    });

    it("answers a resend by its op id with what the first call answered, and an id made twice without one as a conflict", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const made = noteOf(["Once."]);
      const first = await workspace.items.create({ ...made, opId: OP_ID });
      assert.deepStrictEqual(await workspace.items.create({ ...made, opId: OP_ID }), first);
      assert.strictEqual(await codeOf(workspace.items.create(made)), "CONFLICT");
      assert.strictEqual(await itemCount(accountId), 1);
      assert.strictEqual(await headOf(accountId), first.item.seq);
    });

    it("keeps thousands of blocks as a new item's body, in reading order", async () => {
      const { workspace } = await personalWorkspace();
      const made = noteOf(Array.from({ length: 2000 }, (_, at) => `line ${String(at)}`));
      await workspace.items.create(made);
      const { blocks } = await workspace.items.get({ id: made.id });
      assert.deepStrictEqual(
        blocks.map(({ block }) => block.id),
        made.blocks.map(({ block }) => block.id),
      );
    });

    it("lands a pill showing what its source gives, whatever display the call sent", async () => {
      const { workspace } = await personalWorkspace();
      const made = noteOf([]);
      const sum = pillParagraph(`${made.id}-sum`, "2+2", "5");

      const { item: landed } = await workspace.items.create({
        ...made,
        blocks: [{ block: sum, section: "note" }],
      });

      assert.strictEqual(landed.card.preview, "4");
      const { blocks } = await workspace.items.get({ id: made.id });
      assert.deepStrictEqual(blocks, [
        { block: pillParagraph(sum.id, "2+2", "4"), section: "note" },
      ]);
    });

    it("refuses a body past what one holds as too large, landing none of it", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const line = "x".repeat(BLOCK_MAX_BYTES - 1024);
      const made = noteOf(Array.from({ length: 5 }, () => line));
      assert.strictEqual(await codeOf(workspace.items.create(made)), "PAYLOAD_TOO_LARGE");
      assert.strictEqual(await itemCount(accountId), 0);
      assert.strictEqual(await headOf(accountId), 0);
    });
  });

  describe("folders and lists", () => {
    it("makes folders and lists as items, refusing a parent gone or of a kind that holds no such child", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const travel = await createFolder(workspace, "Travel");
      const rome = await createFolder(workspace, "Rome", { parentId: travel });
      const shelf = await createFolder(workspace, "Shelf", { kind: "list", parentId: travel });
      const inShelf = await note(workspace, ["Read."], { parentId: shelf });

      assert.partialDeepStrictEqual(await workspace.items.row({ id: rome }), {
        fields: { kind: "folder", parentId: travel, title: "Rome" },
      });
      assert.partialDeepStrictEqual(await workspace.items.row({ id: inShelf }), {
        fields: { kind: "note", parentId: shelf },
      });
      assert.partialDeepStrictEqual(
        await refusalOf(createFolder(workspace, "Lost", { parentId: newId() })),
        { code: "NOT_FOUND", defined: true },
      );
      assert.partialDeepStrictEqual(
        await refusalOf(createFolder(workspace, "Nested", { parentId: shelf })),
        { code: "CONFLICT", defined: true },
      );
      assert.partialDeepStrictEqual(
        await refusalOf(
          createFolder(workspace, "Under a note", { kind: "list", parentId: inShelf }),
        ),
        { code: "CONFLICT", defined: true },
      );
      const folders = await liveFolders(accountId);
      assert.strictEqual(folders.length, 2);
      assert.partialDeepStrictEqual(folders, [{ name: "Rome" }, { name: "Travel" }]);
    });

    it("refuses moving a folder under itself or below, and an item under a kind that holds no such child", async () => {
      const { workspace } = await personalWorkspace();
      const top = await createFolder(workspace, "Top");
      const under = await createFolder(workspace, "Under", { parentId: top });
      const idea = await note(workspace, ["Idea."]);
      const link = await workspace.items.saveLink({ url: "https://example.com/held" });

      assert.partialDeepStrictEqual(
        await refusalOf(workspace.items.organize({ ids: [top], parent: { id: under } })),
        { code: "CONFLICT", defined: true },
      );
      assert.partialDeepStrictEqual(
        await refusalOf(workspace.items.organize({ ids: [top], parent: { id: top } })),
        { code: "CONFLICT", defined: true },
      );
      assert.partialDeepStrictEqual(
        await refusalOf(workspace.items.organize({ ids: [idea], parent: { id: link.item.id } })),
        { code: "CONFLICT", defined: true },
      );
      assert.partialDeepStrictEqual(
        await workspace.items.organize({ ids: [link.item.id], parent: { id: idea } }),
        { items: [{ id: link.item.id, parentId: idea }] },
      );
      assert.partialDeepStrictEqual(
        await workspace.items.organize({ ids: [under], parent: null }),
        {
          items: [{ id: under, parentId: null }],
        },
      );
    });

    it("deletes the folders and lists under a folder it deletes, and lists what they held at the top", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const travel = await createFolder(workspace, "Travel");
      const rome = await createFolder(workspace, "Rome", { parentId: travel });
      const shelf = await createFolder(workspace, "Shelf", { kind: "list", parentId: travel });
      const kept = await note(workspace, ["Kept."], { parentId: rome });

      const deleted = await workspace.items.delete({ ids: [travel] });
      assert.deepStrictEqual(deleted.deleted.toSorted(), [travel, rome, shelf].toSorted());
      assert.deepStrictEqual(await liveFolders(accountId), []);
      assert.partialDeepStrictEqual(await workspace.items.row({ id: kept }), {
        fields: { deletedAt: null, parentId: rome },
      });

      const top = await workspace.listing.children({ parentId: null });
      assert.deepStrictEqual(
        top.children.map(({ id }) => id),
        [kept],
      );
      const binned = await workspace.listing.page({ limit: 10, scope: { kind: "deleted" } });
      assert.deepStrictEqual(
        binned.items.map(({ id }) => id).toSorted(),
        [travel, rome, shelf].toSorted(),
      );
    });

    it("files items into a folder by its path, making what is missing, and by its id", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const one = await note(workspace, ["One."]);
      const two = await note(workspace, ["Two."]);

      const filed = await workspace.items.organize({
        ids: [one, two],
        parent: { path: "Projects/Garden" },
        pinned: true,
      });

      const [garden, projects] = await liveFolders(accountId);
      assert.partialDeepStrictEqual(projects, { name: "Projects", parentId: null });
      assert.partialDeepStrictEqual(garden, { name: "Garden", parentId: projects?.id });
      assert.strictEqual(filed.items.length, 2);
      assert.partialDeepStrictEqual(filed.items, [
        { parentId: garden?.id, id: one, pinned: true },
        { parentId: garden?.id, id: two, pinned: true },
      ]);

      await workspace.items.organize({ ids: [one], parent: { path: "projects/GARDEN" } });
      const folders = await liveFolders(accountId);
      assert.strictEqual(folders.length, 2);

      const moved = await workspace.items.organize({
        ids: [one],
        parent: { id: projects?.id ?? "" },
        title: "One, renamed",
      });

      assert.strictEqual(moved.items.length, 1);
      assert.partialDeepStrictEqual(moved.items, [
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

      const { item: made } = await workspace.items.createNote(input);
      assert.partialDeepStrictEqual(made.fields, { kind: "note", title: "Plan" });
      const [journal] = await liveFolders(accountId);
      assert.strictEqual(made.fields.parentId, journal?.id);
      const { blocks } = await workspace.items.get({ id: made.id });
      assert.deepStrictEqual(
        blocks.map(({ section }) => section),
        ["note", "note"],
      );
      assert.deepStrictEqual(await workspace.items.createNote(input), { item: made });
      assert.strictEqual(await itemCount(accountId), 2);
    });

    it("takes a path's names trimmed, and refuses one no folder can hold", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const id = await note(workspace, ["Short."]);

      for (const path of [`Work/${"x".repeat(256)}`, " / "]) {
        assert.strictEqual(
          await codeOf(workspace.items.organize({ ids: [id], parent: { path } })),
          "BAD_REQUEST",
        );
      }

      const { items } = await workspace.items.organize({
        ids: [id],
        parent: { path: " Work / Reading " },
      });

      const folders = await liveFolders(accountId);
      assert.deepStrictEqual(
        folders.map(({ name }) => name),
        ["Reading", "Work"],
      );
      assert.strictEqual(items[0]?.parentId, folders[0]?.id);
    });
  });

  describe("properties", () => {
    it("lands each property only over the value it was read at, and lands nothing of a stale write", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const id = await note(workspace, ["A line."]);

      const draft = await workspace.write({
        itemId: id,
        ops: [{ key: "status", op: "property", value: "draft" }],
      });

      const done = await workspace.write({
        itemId: id,
        ops: [{ base: "draft", key: "status", op: "property", value: "done" }],
      });

      assert.strictEqual(done.item.seq, draft.item.seq + 1);

      assert.strictEqual(
        await codeOf(
          workspace.write({
            itemId: id,
            ops: [
              { key: "rating", op: "property", value: 5 },
              { base: "draft", key: "status", op: "property", value: "a lost edit" },
            ],
          }),
        ),
        "CONFLICT",
      );
      assert.strictEqual(await headOf(accountId), done.item.seq);
      assert.deepStrictEqual(await propertiesOf(workspace, id), { status: "done" });
      assert.strictEqual(
        await codeOf(
          workspace.write({ itemId: newId(), ops: [{ key: "a", op: "property", value: 1 }] }),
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
        await workspace.write({ itemId: id, ops: [{ key, op: "property", value }] });
      }

      assert.deepStrictEqual(await propertiesOf(workspace, id), {
        rating: "From the phone",
        status: "From the laptop",
      });
    });

    it("refuses a property past the item's caps as too large, landing none of it", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const id = await note(workspace, ["A line."]);

      const { item: held } = await workspace.write({
        itemId: id,
        ops: [{ key: "notes", op: "property", value: "x".repeat(200 * 1024) }],
      });

      assert.strictEqual(
        await codeOf(
          workspace.write({
            itemId: id,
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

      assert.deepStrictEqual(await refusalOf(workspace.items.createFile(input)), {
        code: "BLOB_MISSING",
        data: { shas: [SHA] },
        defined: true,
      });
      await seedBlob(accountId, SHA, { mime: "image/png" });
      assert.partialDeepStrictEqual(await workspace.items.createFile(input), {
        item: {
          fields: { kind: "image", originalName: "photo.png", originalSha: SHA },
          id: input.id,
        },
      });
      assert.deepStrictEqual(
        await db
          .select({ itemId: itemBlob.itemId })
          .from(itemBlob)
          .where(eq(itemBlob.accountId, accountId)),
        [{ itemId: input.id }],
      );
    });

    it("keeps the words a blob was saved with as its note", async () => {
      const { accountId, workspace } = await personalWorkspace();
      await seedBlob(accountId, SHA, { mime: "image/png" });

      const { item: made } = await workspace.items.createFile({
        parentId: null,
        id: newId(),
        name: "screenshot.png",
        note: "The pricing table, before the change.",
        savedAt: SAVED_AT,
        sha: SHA,
      });

      const { blocks } = await workspace.items.get({ id: made.id });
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
      assert.deepStrictEqual(await refusalOf(workspace.items.create(made)), {
        code: "BLOB_MISSING",
        data: { shas: [SHA] },
        defined: true,
      });
      await seedBlob(accountId, SHA);
      await workspace.items.create(made);
      assert.deepStrictEqual(
        await db
          .select({ itemId: itemBlob.itemId })
          .from(itemBlob)
          .where(eq(itemBlob.accountId, accountId)),
        [{ itemId: made.id }],
      );
    });

    it("touches the files an item named as it is purged, so they wait a day for another name", async () => {
      const { accountId, workspace } = await personalWorkspace();
      await seedBlob(accountId, SHA, { touchedAt: 1 });
      const id = newId();
      await workspace.items.createFile({
        parentId: null,
        id,
        name: "photo.png",
        savedAt: SAVED_AT,
        sha: SHA,
      });
      await workspace.items.delete({ ids: [id] });
      const before = Date.now();
      await workspace.items.purge({ ids: [id] });
      assert.deepStrictEqual(
        await db
          .select({ itemId: itemBlob.itemId })
          .from(itemBlob)
          .where(eq(itemBlob.accountId, accountId)),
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
    it("never reads or changes another account's items", async () => {
      const { accountId, workspace: mine } = await personalWorkspace();
      const theirs = workspaceAs(sessionPrincipal(await makeAccount()));
      const id = await note(mine, ["Mine alone."], { title: "Mine" });
      const row = await mine.items.row({ id });

      assert.strictEqual(await codeOf(theirs.items.get({ id })), "NOT_FOUND");
      assert.strictEqual(await codeOf(theirs.items.row({ id })), "NOT_FOUND");
      assert.strictEqual(
        await codeOf(theirs.items.organize({ ids: [id], pinned: true })),
        "NOT_FOUND",
      );
      assert.strictEqual(
        await codeOf(theirs.write({ itemId: id, ops: [{ key: "a", op: "property", value: 1 }] })),
        "NOT_FOUND",
      );
      assert.deepStrictEqual(await theirs.items.delete({ ids: [id] }), {
        deleted: [],
        missing: [id],
      });
      assert.deepStrictEqual(await theirs.items.purge({ ids: [id] }), {
        missing: [id],
        purged: [],
      });
      assert.deepStrictEqual(await mine.items.row({ id }), row);
      assert.strictEqual(await itemCount(accountId), 1);
    });

    it("refuses every write to a grant that only reads, and reads for it", async () => {
      const accountId = await makeAccount();
      const held = await seedItem(accountId, { fields: noteFixture({ title: "Held" }) });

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
      assert.partialDeepStrictEqual(await reader.items.row({ id: held.id }), { id: held.id });
      assert.partialDeepStrictEqual(await refusalOf(reader.items.create(noteOf(["No."]))), {
        code: "FORBIDDEN",
        defined: false,
      });
      assert.partialDeepStrictEqual(await refusalOf(reader.items.delete({ ids: [held.id] })), {
        code: "FORBIDDEN",
      });
      assert.strictEqual(await itemCount(accountId), 1);

      await grant(["workspace", "workspace:read"]).items.delete({ ids: [held.id] });
      const { fields } = await reader.items.row({ id: held.id });
      assert.ok(Number.isFinite(fields.deletedAt));
    });
  });
});
