import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { PropertyValue } from "../workspace/workspace-file.ts";
import type { BodyBlock } from "../workspace/derive-file.ts";
import { FILE_FIELD_CAPS } from "../files/file-field-caps.ts";
import { newIdSchema } from "../workspace/workspace-wire.ts";
import type { WorkspaceBlock } from "../workspace/workspace-nodes.ts";
import type { View } from "../workspace/views.ts";
import type { V1Client } from "../rpc/v1-contract.ts";
import { isOrpcError } from "../rpc/v1-errors.ts";
import { paragraph } from "./workspace-files.test-utils.ts";

type Workspace = V1Client["workspace"];

interface WorkspaceHost {
  readonly workspace: Workspace;
  readonly upload: (bytes: Uint8Array<ArrayBuffer>, mime: string) => Promise<string>;
  readonly runDue: () => Promise<void>;
}

type WithHost = (run: (host: WorkspaceHost) => Promise<void>) => Promise<void>;

const SAVED_AT = 1_700_000_000_000;
const SHA = "a".repeat(64);
const OP_ID = "0190a000-0000-7000-8000-0000000000aa";
const FACTS = { author: null, description: null, lang: null, published: null, site: null };
const PNG = "image/png";

const bytesOf = (text: string) => Uint8Array.from(new TextEncoder().encode(text));

const pictureBlock = (id: string, sha: string) =>
  ({
    children: [{ text: "" }],
    id,
    sha,
    type: "img",
  }) satisfies WorkspaceBlock;

const pictureOf = (id: string, sha: string) =>
  ({
    block: pictureBlock(id, sha),
    section: "note",
  }) satisfies BodyBlock;

const idOf = (n: number) => `0190a000-0000-7000-8000-${n.toString(16).padStart(12, "0")}`;

const refusalOf = async (call: Promise<unknown>) => {
  try {
    await call;
  } catch (error) {
    if (isOrpcError(error)) {
      return { code: error.code, data: error.data };
    }

    throw error;
  }

  throw new Error("the call wrote what the test expected it to refuse");
};

const viewOf = (at: number, name: string, extra: Partial<View> = {}) =>
  ({
    chart: null,
    columns: [],
    computed: [],
    dateBy: null,
    filter: { match: "all", rules: [] },
    groupBy: null,
    id: idOf(at),
    layout: "table",
    name,
    sorts: [],
    source: { kind: "all" },
    ...extra,
  }) satisfies View;

const codeOf = async (call: Promise<unknown>) => {
  const { code } = await refusalOf(call);

  return code;
};

interface Filing {
  readonly title?: string;
}

// A saved web page keeps its article as the note it owns.
const articleOf = async (workspace: Workspace, ownerId: string) => {
  const { files } = await workspace.files.attachments({ id: ownerId });
  const article = files.find(({ kind }) => kind === "md");

  return article === undefined ? null : await workspace.files.get({ id: article.id });
};

const laptopOn = (host: WorkspaceHost) => {
  const { workspace } = host;
  let next = 0;

  const newId = () => {
    next += 1;

    return idOf(next);
  };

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
      parentId: null,
      id,
      savedAt: SAVED_AT + next,
      title: filing.title ?? "",
    };
  };

  const note = async (lines: readonly string[], filing?: Filing) => {
    const made = noteOf(lines, filing);
    await workspace.files.create(made);

    return made.id;
  };

  const page = (url: string, article: WorkspaceBlock[]) => ({
    article,
    coverSha: null,
    facts: { ...FACTS, site: "example.com" },
    parentId: null,
    id: newId(),
    savedAt: SAVED_AT,
    title: "A page",
    url,
  });

  return { ...host, newId, note, noteOf, page };
};

type Laptop = ReturnType<typeof laptopOn>;

export const workspaceConformance = (withHost: WithHost) => {
  const withLaptop = async (act: (laptop: Laptop) => Promise<void>) => {
    await withHost(async (host) => {
      await act(laptopOn(host));
    });
  };

  describe("what a client reads of a workspace", () => {
    it("answers a file whole in reading order and its row without its body, one in Deleted too, and none it lacks", async () => {
      await withLaptop(async ({ workspace, newId, noteOf }) => {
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
    });

    it("searches the live side for a file's exact text in any case, with the passage that matched", async () => {
      await withLaptop(async ({ workspace, note }) => {
        const gone = await note(["A fox long gone."]);
        await workspace.files.delete({ ids: [gone] });
        const kept = await note(["The fox naps in the sun."]);
        await note(["The dog barks."]);

        const live = await workspace.listing.page({
          limit: 10,
          scope: { kind: "all" },
          words: "FOX",
        });

        assert.deepStrictEqual(
          live.files.map(({ id }) => id),
          [kept],
        );
        assert.match(live.files[0]?.snippet ?? "", /fox/u);
      });
    });

    it("searches Deleted for a file's exact text in any case, apart from the live side", async () => {
      await withLaptop(async ({ workspace, note }) => {
        const gone = await note(["A fox long gone."]);
        const dog = await note(["A dog long gone."]);
        await note(["The fox naps in the sun."]);
        await workspace.files.delete({ ids: [gone, dog] });

        const deleted = await workspace.listing.page({
          limit: 10,
          scope: { kind: "deleted" },
          words: "FOX",
        });

        assert.deepStrictEqual(
          deleted.files.map(({ id }) => id),
          [gone],
        );
        assert.match(deleted.files[0]?.snippet ?? "", /fox/u);
      });
    });
  });

  describe("what a screen writes of a workspace beyond its ops", () => {
    it("mints an id as a device does for a link saved without one", async () => {
      await withLaptop(async ({ workspace }) => {
        const { created, file } = await workspace.files.saveLink({
          url: "https://example.com/a",
        });

        assert.strictEqual(created, true);
        assert.strictEqual(newIdSchema.safeParse(file.id).success, true);
        const again = await workspace.files.saveLink({ url: "https://example.com/b" });
        assert.notStrictEqual(again.file.id, file.id);
      });
    });

    it("organizes: a folder by its id, a pin and a title", async () => {
      await withLaptop(async ({ workspace, newId, note }) => {
        const reading = newId();
        await workspace.files.create({
          blocks: [],
          id: reading,
          kind: "folder",
          parentId: null,
          savedAt: 1,
          title: "Reading",
        });
        const id = await note(["Plans for later."], { title: "Plans" });

        const { files } = await workspace.files.organize({
          parent: { id: reading },
          ids: [id],
          pinned: true,
          title: "Trip",
        });

        assert.strictEqual(files.length, 1);
        assert.partialDeepStrictEqual(files, [
          {
            parentId: reading,
            id,
            pinned: true,
            title: "Trip",
          },
        ]);
        const { fields: tripFields } = await workspace.files.get({ id });
        assert.partialDeepStrictEqual(tripFields, { parentId: reading, title: "Trip" });
      });
    });

    it("refuses an organize naming a file or a folder it lacks, writing none of it", async () => {
      await withLaptop(async ({ workspace, newId, note }) => {
        const id = await note(["Kept."], { title: "Kept" });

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
      });
    });

    it("keeps an attachment with its owner: listed only there, deleted, restored and purged with it", async () => {
      await withLaptop(async ({ workspace, note, noteOf }) => {
        const owner = await note(["Owner."], { title: "Owner" });
        const attached = noteOf(["Attached."], { title: "Attached" });
        await workspace.files.create({ ...attached, ownerId: owner });

        const listed = await workspace.files.attachments({ id: owner });
        assert.deepStrictEqual(
          listed.files.map(({ id }) => id),
          [attached.id],
        );
        const all = await workspace.listing.page({ limit: 10, scope: { kind: "all" } });
        assert.deepStrictEqual(
          all.files.map(({ id }) => id),
          [owner],
        );

        const deleted = await workspace.files.delete({ ids: [owner] });
        assert.deepStrictEqual(deleted.deleted.toSorted(), [owner, attached.id].toSorted());
        const binned = await workspace.listing.page({ limit: 10, scope: { kind: "deleted" } });
        assert.deepStrictEqual(
          binned.files.map(({ id }) => id),
          [owner],
        );

        await workspace.files.restore({ ids: [owner] });
        const restored = await workspace.files.row({ id: attached.id });
        assert.strictEqual(restored.fields.deletedAt, null);

        await workspace.files.delete({ ids: [owner] });
        assert.deepStrictEqual(await workspace.files.purge({ ids: [owner] }), {
          missing: [],
          purged: [owner, attached.id],
        });
        assert.strictEqual(await codeOf(workspace.files.row({ id: attached.id })), "NOT_FOUND");
      });
    });

    it("deletes, restores and purges a folder with what it holds, but for what was deleted before it", async () => {
      await withLaptop(async ({ workspace, newId, note, noteOf }) => {
        const [travel, rome] = [newId(), newId()];

        for (const [id, parentId] of [
          [travel, null],
          [rome, travel],
        ] as const) {
          await workspace.files.create({
            blocks: [],
            id,
            kind: "folder",
            parentId,
            savedAt: SAVED_AT,
            title: "Folder",
          });
        }

        const [plan, before, elsewhere] = await Promise.all([
          note(["Plan."]),
          note(["Deleted before."]),
          note(["Elsewhere."]),
        ]);

        await workspace.files.organize({ ids: [plan, before], parent: { id: rome } });
        const attached = noteOf(["Attached."]);
        await workspace.files.create({ ...attached, ownerId: plan });
        await workspace.files.delete({ ids: [before] });

        const together = [travel, rome, plan, attached.id].toSorted();
        const { deleted } = await workspace.files.delete({ ids: [travel] });
        assert.deepStrictEqual(deleted.toSorted(), together);
        const left = await workspace.listing.page({ limit: 10, scope: { kind: "all" } });
        assert.deepStrictEqual(
          left.files.map(({ id }) => id),
          [elsewhere],
        );

        const { restored } = await workspace.files.restore({ ids: [travel] });
        assert.deepStrictEqual(restored.toSorted(), together);
        assert.partialDeepStrictEqual(await workspace.files.row({ id: plan }), {
          fields: { deletedAt: null, parentId: rome },
        });
        const stillGone = await workspace.files.row({ id: before });
        assert.notStrictEqual(stillGone.fields.deletedAt, null);

        await workspace.files.delete({ ids: [travel] });
        const { missing, purged } = await workspace.files.purge({ ids: [travel] });
        assert.deepStrictEqual(
          { missing, purged: purged.toSorted() },
          { missing: [], purged: together },
        );
        assert.partialDeepStrictEqual(await workspace.listing.scopes(), { deleted: 1, total: 1 });
      });
    });

    it("keeps what a folder deleted forever holds when it's named as an exception", async () => {
      await withLaptop(async ({ workspace, newId, note }) => {
        const folder = newId();
        await workspace.files.create({
          blocks: [],
          id: folder,
          kind: "folder",
          parentId: null,
          savedAt: 1,
          title: "Trips",
        });
        const [gone, kept] = await Promise.all([note(["Gone."]), note(["Kept."])]);
        await workspace.files.organize({ ids: [gone, kept], parent: { id: folder } });
        await workspace.files.delete({ ids: [folder] });

        const { purged } = await workspace.files.purge({ except: [kept], ids: [folder] });
        assert.deepStrictEqual(purged.toSorted(), [folder, gone].toSorted());
        const left = await workspace.files.row({ id: kept });
        assert.notStrictEqual(left.fields.deletedAt, null);
      });
    });

    it("leaves in Deleted what a restored folder holds when it's named as an exception", async () => {
      await withLaptop(async ({ workspace, newId, note }) => {
        const folder = newId();
        await workspace.files.create({
          blocks: [],
          id: folder,
          kind: "folder",
          parentId: null,
          savedAt: 1,
          title: "Trips",
        });
        const [back, left] = await Promise.all([note(["Back."]), note(["Left."])]);
        await workspace.files.organize({ ids: [back, left], parent: { id: folder } });
        await workspace.files.delete({ ids: [folder] });

        const { restored } = await workspace.files.restore({ except: [left], ids: [folder] });
        assert.deepStrictEqual(restored.toSorted(), [folder, back].toSorted());
        const stays = await workspace.files.row({ id: left });
        assert.notStrictEqual(stays.fields.deletedAt, null);
      });
    });

    it("refuses an attachment filed in a folder, owned by a folder, an attachment or nothing", async () => {
      await withLaptop(async ({ workspace, newId, note, noteOf }) => {
        const owner = await note(["Owner."]);
        const attached = noteOf(["Attached."]);
        await workspace.files.create({ ...attached, ownerId: owner });
        const folder = newId();
        await workspace.files.create({
          blocks: [],
          id: folder,
          kind: "folder",
          parentId: null,
          savedAt: 1,
          title: "Folder",
        });

        const attempt = async (ownerId: string, parentId: string | null = null) =>
          await codeOf(workspace.files.create({ ...noteOf(["Again."]), ownerId, parentId }));

        assert.strictEqual(await attempt(owner, folder), "CONFLICT");
        assert.strictEqual(await attempt(folder), "CONFLICT");
        assert.strictEqual(await attempt(attached.id), "CONFLICT");
        assert.strictEqual(await attempt(newId()), "NOT_FOUND");
      });
    });

    it("types a property by its first value across the workspace, and carries a rename, retype or removal to every file", async () => {
      await withLaptop(async ({ workspace, note }) => {
        const first = await note(["First."]);
        const second = await note(["Second."]);

        const set = async (fileId: string, key: string, value: PropertyValue) =>
          await workspace.write({ fileId, ops: [{ key, op: "property", value }] });

        await set(first, "Due", "2026-12-19");
        await set(first, "Points", "3");
        await set(second, "Stage", ["Draft"]);
        await set(second, "points", 5);

        assert.partialDeepStrictEqual(await workspace.files.get({ id: first }), {
          fields: { properties: { Due: { end: null, start: "2026-12-19" }, Points: "3" } },
        });
        assert.partialDeepStrictEqual(await workspace.files.get({ id: second }), {
          fields: { properties: { Points: "5", Stage: ["Draft"] } },
        });
        assert.strictEqual(await codeOf(set(second, "Due", "someday")), "BAD_REQUEST");

        const { properties } = await workspace.properties.list();
        assert.deepStrictEqual(
          properties.map(({ name, type }) => [name, type]),
          [
            ["Due", "date"],
            ["Points", "text"],
            ["Stage", "multi_select"],
          ],
        );

        await workspace.properties.save({
          name: "Points",
          property: { format: "number", name: "Score", type: "number" },
        });
        await workspace.properties.save({
          name: "Stage",
          property: { name: "Stage", options: [{ color: "blue", name: "Ready" }], type: "select" },
          renamedOptions: [{ from: "Draft", to: "Ready" }],
        });
        assert.partialDeepStrictEqual(await workspace.files.get({ id: second }), {
          fields: { properties: { Score: 5, Stage: "Ready" } },
        });
        assert.strictEqual(
          await codeOf(
            workspace.properties.save({ name: "Score", property: { name: "Due", type: "date" } }),
          ),
          "CONFLICT",
        );

        await workspace.properties.remove({ name: "due" });
        const held = await workspace.files.get({ id: first });
        assert.deepStrictEqual(held.fields.properties, { Score: 3 });
      });
    });

    it("deletes and restores files, naming the ids it could not change, and moves none already there", async () => {
      await withLaptop(async ({ workspace, newId, note }) => {
        const id = await note(["Soon gone."]);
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
    });

    it("leaves in Deleted a file whose address another file holds now, and says which", async () => {
      await withLaptop(async ({ workspace }) => {
        const url = "https://example.com/held";
        const { file: first } = await workspace.files.saveLink({ url });
        await workspace.files.delete({ ids: [first.id] });
        await workspace.files.saveLink({ url });
        assert.deepStrictEqual(await workspace.files.restore({ ids: [first.id] }), {
          addressHeld: [first.id],
          missing: [],
          restored: [],
        });
      });
    });

    it("empties Deleted for good, counts any other id missing, and never makes a purged id again", async () => {
      await withLaptop(async ({ workspace, newId, note, noteOf }) => {
        const made = noteOf(["Gone."]);
        await workspace.files.create(made);
        const kept = await note(["Kept."]);
        await workspace.files.delete({ ids: [made.id] });
        const stranger = newId();

        assert.deepStrictEqual(await workspace.files.purge({ ids: [made.id, kept, stranger] }), {
          missing: [kept, stranger],
          purged: [made.id],
        });
        assert.strictEqual(await codeOf(workspace.files.get({ id: made.id })), "NOT_FOUND");
        assert.strictEqual(await codeOf(workspace.files.row({ id: made.id })), "NOT_FOUND");
        assert.partialDeepStrictEqual(await workspace.listing.scopes(), { deleted: 0, total: 1 });
        assert.strictEqual(await codeOf(workspace.files.create(made)), "CONFLICT");
      });
    });

    it("reads a link's page again, and has no page to read for a note", async () => {
      await withLaptop(async ({ workspace, note }) => {
        const { file } = await workspace.files.saveLink({ url: "https://example.com/page" });
        const id = await note(["Mine."]);

        assert.partialDeepStrictEqual(await workspace.files.refresh({ id: file.id }), {
          file: { fields: { reading: { at: null, state: "pending" } }, id: file.id },
        });
        assert.strictEqual(await codeOf(workspace.files.refresh({ id })), "NOT_FOUND");
      });
    });

    it("answers a save of an address it holds with that file as it stands", async () => {
      await withLaptop(async ({ workspace, page }) => {
        const url = "https://example.com/fox";

        const first = await workspace.files.save(page(url, [paragraph("p1", "The fox jumps.")]));

        assert.strictEqual(first.created, true);

        const held = { created: false, file: first.file };
        assert.deepStrictEqual(
          await workspace.files.save(page(`${url}#top`, [paragraph("p2", "Now the fox naps.")])),
          held,
        );
        assert.deepStrictEqual(
          await workspace.files.saveLink({ note: "Read this one first.", url }),
          held,
        );
        const whole = await workspace.files.get({ id: first.file.id });
        assert.deepStrictEqual(whole.blocks, []);
        const article = await articleOf(workspace, first.file.id);
        assert.partialDeepStrictEqual(article, {
          blocks: [{ block: { id: "p1" }, section: "note" }],
          fields: { kind: "md", ownerId: first.file.id, title: "Article" },
        });
        assert.strictEqual(article?.blocks.length, 1);
      });
    });

    it("finds a saved page by its article's words, the page shown and not its article", async () => {
      await withLaptop(async ({ workspace, page }) => {
        const saved = await workspace.files.save(
          page("https://example.com/otter", [paragraph("p1", "Otters juggle pebbles.")]),
        );

        const found = await workspace.listing.page({
          limit: 10,
          scope: { kind: "all" },
          words: "juggle",
        });

        assert.deepStrictEqual(
          found.files.map(({ id }) => id),
          [saved.file.id],
        );
      });
    });

    it("answers a save of a held address it has read with that file, though the save names a cover never sent up", async () => {
      await withLaptop(async ({ workspace, page }) => {
        const url = "https://example.com/read";
        const first = await workspace.files.save(page(url, [paragraph("p1", "The fox jumps.")]));

        assert.deepStrictEqual(
          await workspace.files.save({
            ...page(url, [paragraph("p2", "Now the fox naps.")]),
            coverSha: SHA,
          }),
          { created: false, file: first.file },
        );
      });
    });

    it("saves a page with its cover once the cover's bytes are up, and refuses one whose bytes never were", async () => {
      await withLaptop(async ({ workspace, page, upload }) => {
        const url = "https://example.com/covered";
        const read = page(url, [paragraph("p1", "The fox jumps.")]);
        assert.deepStrictEqual(await refusalOf(workspace.files.save({ ...read, coverSha: SHA })), {
          code: "BLOB_MISSING",
          data: { shas: [SHA] },
        });

        const cover = await upload(bytesOf("a cover"), PNG);
        assert.partialDeepStrictEqual(await workspace.files.save({ ...read, coverSha: cover }), {
          created: true,
          file: { fields: { coverSha: cover, url }, id: read.id },
        });
      });
    });

    it("lands a device's read with its cover on a held link waiting for its page, the cover's bytes checked as it lands", async () => {
      await withLaptop(async ({ workspace, page, upload }) => {
        const url = "https://example.com/covered-later";
        const stub = await workspace.files.saveLink({ url });
        const read = page(url, [paragraph("p1", "The fox jumps.")]);
        assert.deepStrictEqual(await refusalOf(workspace.files.save({ ...read, coverSha: SHA })), {
          code: "BLOB_MISSING",
          data: { shas: [SHA] },
        });
        assert.partialDeepStrictEqual(await workspace.files.row({ id: stub.file.id }), stub.file);

        const cover = await upload(bytesOf("a cover"), PNG);
        assert.partialDeepStrictEqual(await workspace.files.save({ ...read, coverSha: cover }), {
          created: false,
          file: { fields: { coverSha: cover, reading: { state: "read" } }, id: stub.file.id },
        });
      });
    });

    it("saves a page whose article shows a picture once the picture's bytes are up, new or on a held link, and refuses it before", async () => {
      await withLaptop(async ({ workspace, page, upload }) => {
        const url = "https://example.com/pictured";
        const unsent = [paragraph("p1", "The fox jumps."), pictureBlock("p2", SHA)];
        const missing = { code: "BLOB_MISSING", data: { shas: [SHA] } };
        assert.deepStrictEqual(await refusalOf(workspace.files.save(page(url, unsent))), missing);
        const stub = await workspace.files.saveLink({ url });
        assert.deepStrictEqual(await refusalOf(workspace.files.save(page(url, unsent))), missing);
        assert.partialDeepStrictEqual(await workspace.files.row({ id: stub.file.id }), stub.file);

        const sha = await upload(bytesOf("a picture on the page"), PNG);
        await workspace.files.save(page(url, [pictureBlock("p2", sha)]));
        assert.partialDeepStrictEqual(await workspace.files.get({ id: stub.file.id }), {
          blocks: [],
          fields: { reading: { state: "read" } },
        });
        const article = await articleOf(workspace, stub.file.id);
        assert.strictEqual(article?.blocks.length, 1);
        assert.partialDeepStrictEqual(article, {
          blocks: [{ block: { id: "p2", sha }, section: "note" }],
        });
      });
    });

    it("lands a device's read on a held link still waiting for its page, the name the person gave kept", async () => {
      await withLaptop(async ({ workspace, page }) => {
        const url = "https://example.com/saved-later";
        const stub = await workspace.files.saveLink({ title: "My name for it", url });
        assert.deepStrictEqual(await workspace.files.save(page(url, [])), {
          created: false,
          file: stub.file,
        });

        const saved = await workspace.files.save({
          ...page(url, [paragraph("p1", "The fox jumps.")]),
          facts: { ...FACTS, author: "A. Writer" },
          note: "Words the read brought.",
        });

        assert.partialDeepStrictEqual(saved, {
          created: false,
          file: {
            fields: {
              author: "A. Writer",
              reading: { state: "read" },
              title: "My name for it",
            },
            id: stub.file.id,
          },
        });
        const whole = await workspace.files.get({ id: stub.file.id });
        assert.deepStrictEqual(whole.blocks, []);
        const article = await articleOf(workspace, stub.file.id);
        assert.strictEqual(article?.blocks.length, 1);
        assert.partialDeepStrictEqual(article?.blocks, [{ block: { id: "p1" }, section: "note" }]);

        assert.deepStrictEqual(
          await workspace.files.save(page(url, [paragraph("p2", "Now the fox naps.")])),
          { created: false, file: saved.file },
        );
      });
    });

    it("makes a file of bytes sent up first, its kind by the type they were sent as, and refuses one whose bytes never were", async () => {
      await withLaptop(async ({ workspace, newId, upload }) => {
        const fileOf = (sha: string) => ({
          parentId: null,
          id: newId(),
          name: "pier.png",
          savedAt: SAVED_AT,
          sha,
        });

        assert.deepStrictEqual(await refusalOf(workspace.files.upload(fileOf(SHA))), {
          code: "BLOB_MISSING",
          data: { shas: [SHA] },
        });

        const sha = await upload(bytesOf("a photo of the pier"), PNG);
        const made = fileOf(sha);
        await workspace.files.upload(made);
        const filed = await workspace.files.get({ id: made.id });
        assert.strictEqual(filed.blocks.length, 0);
        assert.partialDeepStrictEqual(filed, {
          fields: {
            coverSha: sha,
            kind: "image",
            originalName: "pier.png",
            originalSha: sha,
            title: "pier",
          },
        });
      });
    });

    it("makes a note whose block names a file sent up first, and refuses one naming bytes never sent", async () => {
      await withLaptop(async ({ workspace, noteOf, upload }) => {
        const unsent = noteOf([]);
        assert.deepStrictEqual(
          await refusalOf(
            workspace.files.create({ ...unsent, blocks: [pictureOf(`${unsent.id}-0`, SHA)] }),
          ),
          { code: "BLOB_MISSING", data: { shas: [SHA] } },
        );

        const sha = await upload(bytesOf("a picture in a note"), PNG);
        const made = noteOf([]);
        await workspace.files.create({ ...made, blocks: [pictureOf(`${made.id}-0`, sha)] });
        const shown = await workspace.files.get({ id: made.id });
        assert.strictEqual(shown.blocks.length, 1);
        assert.partialDeepStrictEqual(shown, {
          blocks: [{ block: { id: `${made.id}-0`, sha, type: "img" }, section: "note" }],
        });
      });
    });

    it("refuses a write past a file's caps, writing none of it", async () => {
      await withLaptop(async ({ workspace, note }) => {
        const id = await note(["Full."]);
        const before = await workspace.files.row({ id });

        assert.strictEqual(
          await codeOf(
            workspace.write({
              fileId: id,
              ops: [
                {
                  key: "notes",
                  op: "property",
                  value: "x".repeat(FILE_FIELD_CAPS.propertiesBytes),
                },
              ],
            }),
          ),
          "PAYLOAD_TOO_LARGE",
        );
        assert.deepStrictEqual(await workspace.files.row({ id }), before);
      });
    });

    it("answers a resend by its op id with what the first call answered, and an id made twice without one as a conflict", async () => {
      await withLaptop(async ({ workspace, noteOf }) => {
        const made = noteOf(["Once."]);
        const first = await workspace.files.create({ ...made, opId: OP_ID });
        assert.deepStrictEqual(await workspace.files.create({ ...made, opId: OP_ID }), first);
        assert.strictEqual(await codeOf(workspace.files.create(made)), "CONFLICT");
        assert.partialDeepStrictEqual(await workspace.listing.scopes(), { total: 1 });
      });
    });
  });

  describe("what a workspace finds by meaning", () => {
    it("names the files nearest a file, never itself or one deleted, once its jobs ran", async () => {
      await withLaptop(async ({ workspace, note, runDue }) => {
        const pools = await note(["Tidal pools hold anemones, starfish and periwinkles."]);
        const rocks = await note(["Starfish and anemones crowd the tidal rock pools at dawn."]);
        await note(["Quarterly budget spreadsheet for the office move."]);
        await runDue();

        const near = await workspace.files.related({ id: pools });
        assert.deepStrictEqual(
          near.files.map(({ id }) => id),
          [rocks],
        );

        await workspace.files.delete({ ids: [rocks] });
        assert.deepStrictEqual(await workspace.files.related({ id: pools }), { files: [] });
      });
    });

    it("lists, when asked, what shares only some of a search's words", async () => {
      await withLaptop(async ({ workspace, note, runDue }) => {
        const pools = await note(["Tidal pools hold anemones, starfish and periwinkles."]);
        await note(["Quarterly budget spreadsheet for the office move."]);
        await runDue();

        const meant = await workspace.listing.page({
          limit: 20,
          meaning: true,
          scope: { kind: "all" },
          words: "starfish lighthouse",
        });

        assert.deepStrictEqual(
          meant.files.map(({ id }) => id),
          [pools],
        );
      });
    });
  });

  describe("a workspace's views", () => {
    it("keeps views by name, a save of one id replacing it, a remove dropping it, and each tells a device the tree moved", async () => {
      await withLaptop(async ({ workspace }) => {
        const { head } = await workspace.changes({});

        const reading = viewOf(901, "Reading", {
          filter: {
            match: "all",
            rules: [{ on: { property: "Status" }, op: "is", value: "Reading" }],
          },
        });

        const papers = viewOf(902, "Papers", { layout: "gallery" });

        await workspace.views.save({ view: reading });
        await workspace.views.save({ view: papers });
        const saved = await workspace.listing.scopes();
        assert.deepStrictEqual(saved.views, [papers, reading]);
        assert.partialDeepStrictEqual(await workspace.changes({ after: head }), {
          moved: { tree: true },
        });

        const renamed: View = { ...reading, name: "Essays" };
        await workspace.views.save({ view: renamed });
        await workspace.views.remove({ id: papers.id });
        const left = await workspace.listing.scopes();
        assert.deepStrictEqual(left.views, [renamed]);
      });
    });

    it("keeps a folder's view only on a live folder, and sends a view the files it looks over", async () => {
      await withLaptop(async ({ workspace, newId, note }) => {
        const folder = newId();
        await workspace.files.create({
          blocks: [],
          id: folder,
          kind: "folder",
          parentId: null,
          savedAt: 1,
          title: "Projects",
        });
        const inside = newId();
        await workspace.files.create({
          blocks: [],
          id: inside,
          kind: "md",
          parentId: folder,
          savedAt: 2,
          title: "Plan",
        });
        const outside = await note(["Loose."]);

        const tab = viewOf(903, "Board", { source: { folderId: folder, kind: "folder" } });
        await workspace.views.save({ view: tab });

        const rows = await workspace.views.rows({ source: tab.source });
        assert.deepStrictEqual(
          rows.files.map(({ id }) => id),
          [inside],
        );
        assert.strictEqual(rows.truncated, false);

        const every = await workspace.views.rows({ source: { kind: "all" } });
        assert.deepStrictEqual(
          new Set(every.files.map(({ id }) => id)),
          new Set([inside, outside]),
        );

        assert.strictEqual(
          await codeOf(
            workspace.views.save({
              view: viewOf(904, "Nowhere", { source: { folderId: outside, kind: "folder" } }),
            }),
          ),
          "CONFLICT",
        );
        assert.strictEqual(
          await codeOf(
            workspace.views.save({
              view: viewOf(905, "Gone", { source: { folderId: newId(), kind: "folder" } }),
            }),
          ),
          "NOT_FOUND",
        );
      });
    });
  });

  describe("a sweep of a workspace, read once its jobs ran", () => {
    it("organizes every file its scope lists but those left out", async () => {
      await withLaptop(async ({ workspace, newId, note, runDue }) => {
        const reading = newId();
        await workspace.files.create({
          blocks: [],
          id: reading,
          kind: "folder",
          parentId: null,
          savedAt: 1,
          title: "Reading",
        });
        const kept = await note(["Left out."]);
        const swept = await note(["Swept."]);

        assert.deepStrictEqual(
          await workspace.files.sweep({
            except: [kept],
            scope: { kind: "all" },
            verb: {
              parent: { id: reading },
              kind: "organize",
              pinned: true,
            },
          }),
          { files: 1, refused: [] },
        );
        await runDue();

        const { fields: sweptFields } = await workspace.files.get({ id: swept });
        assert.strictEqual(sweptFields.parentId, reading);
        assert.ok(Number.isFinite(sweptFields.pinnedAt));
        const { fields: keptFields } = await workspace.files.get({ id: kept });
        assert.partialDeepStrictEqual(keptFields, { parentId: null, pinnedAt: null });
      });
    });

    it("moves a scope to Deleted, back, and out of it for good, leaving in Deleted a file whose address another holds now", async () => {
      await withLaptop(async ({ workspace, note, page, runDue }) => {
        const kept = await note(["Left out."]);
        const swept = await note(["Swept."]);
        const url = "https://example.com/swept";
        const { file: first } = await workspace.files.save(page(url, [paragraph("p1", "First.")]));

        assert.deepStrictEqual(
          await workspace.files.sweep({
            except: [kept],
            scope: { kind: "all" },
            verb: { kind: "delete" },
          }),
          { files: 2, refused: [] },
        );
        await runDue();
        assert.partialDeepStrictEqual(await workspace.listing.scopes(), { deleted: 2, total: 1 });

        await workspace.files.save(page(url, [paragraph("p2", "Second.")]));
        assert.deepStrictEqual(
          await workspace.files.sweep({
            except: [],
            scope: { kind: "deleted" },
            verb: { kind: "restore" },
          }),
          { files: 2, refused: [first.id] },
        );
        await runDue();
        assert.partialDeepStrictEqual(await workspace.listing.scopes(), { deleted: 1, total: 3 });
        assert.partialDeepStrictEqual(await workspace.files.row({ id: swept }), {
          fields: { deletedAt: null },
        });

        assert.deepStrictEqual(
          await workspace.files.sweep({
            except: [],
            scope: { kind: "deleted" },
            verb: { kind: "purge" },
          }),
          { files: 1, refused: [] },
        );
        await runDue();
        assert.partialDeepStrictEqual(await workspace.listing.scopes(), { deleted: 0, total: 3 });
        assert.strictEqual(await codeOf(workspace.files.get({ id: first.id })), "NOT_FOUND");
      });
    });

    it("restores and purges what a folder holds when Deleted is narrowed to folders, but for what it leaves out", async () => {
      await withLaptop(async ({ workspace, newId, note }) => {
        const folder = newId();
        await workspace.files.create({
          blocks: [],
          id: folder,
          kind: "folder",
          parentId: null,
          savedAt: SAVED_AT,
          title: "Trips",
        });
        const [inside, kept] = await Promise.all([note(["Inside."]), note(["Kept."])]);
        await workspace.files.organize({ ids: [inside, kept], parent: { id: folder } });

        await workspace.files.delete({ ids: [folder] });

        const sweepFolders = async (kind: "restore" | "purge") =>
          await workspace.files.sweep({
            except: [kept],
            kinds: ["folder"],
            scope: { kind: "deleted" },
            verb: { kind },
          });

        assert.deepStrictEqual(await sweepFolders("restore"), { files: 2, refused: [] });
        assert.partialDeepStrictEqual(await workspace.files.row({ id: inside }), {
          fields: { deletedAt: null },
        });
        const stillGone = await workspace.files.row({ id: kept });
        assert.notStrictEqual(stillGone.fields.deletedAt, null);

        await workspace.files.delete({ ids: [folder] });
        assert.deepStrictEqual(await sweepFolders("purge"), { files: 2, refused: [] });
        assert.partialDeepStrictEqual(await workspace.listing.scopes(), { deleted: 1, total: 0 });
      });
    });

    it("brings back, of the files it restores at one address, only the one deleted last", async () => {
      await withLaptop(async ({ workspace, newId, page, runDue }) => {
        const url = "https://example.com/twice";
        const [later, earlier] = [newId(), newId()];
        await workspace.files.save({
          ...page(url, [paragraph("p1", "First.")]),
          id: earlier,
          savedAt: SAVED_AT + 1,
        });
        await workspace.files.delete({ ids: [earlier] });
        await workspace.files.save({ ...page(url, [paragraph("p2", "Second.")]), id: later });
        await workspace.files.delete({ ids: [later] });

        assert.deepStrictEqual(
          await workspace.files.sweep({
            except: [],
            scope: { kind: "deleted" },
            verb: { kind: "restore" },
          }),
          { files: 2, refused: [earlier] },
        );
        await runDue();
        assert.partialDeepStrictEqual(await workspace.files.row({ id: later }), {
          fields: { deletedAt: null },
        });
        const earlierRow = await workspace.files.row({ id: earlier });
        assert.ok(Number.isFinite(earlierRow.fields.deletedAt));
      });
    });

    it("brings back, of the files a restore names at one address, only the one deleted last, whichever it names first", async () => {
      await withLaptop(async ({ workspace, newId, page }) => {
        const url = "https://example.com/named-twice";
        const [later, earlier] = [newId(), newId()];
        await workspace.files.save({ ...page(url, [paragraph("p1", "First.")]), id: earlier });
        await workspace.files.delete({ ids: [earlier] });
        await workspace.files.save({ ...page(url, [paragraph("p2", "Second.")]), id: later });
        await workspace.files.delete({ ids: [later] });

        const restored = await workspace.files.restore({ ids: [earlier, later] });

        const [laterArticle, earlierArticle] = await Promise.all(
          [later, earlier].map(async (id) => await articleOf(workspace, id)),
        );

        assert.deepStrictEqual(
          { ...restored, restored: new Set(restored.restored) },
          { addressHeld: [earlier], missing: [], restored: new Set([later, laterArticle?.id]) },
        );
        assert.strictEqual(laterArticle?.fields.deletedAt, null);
        // The earlier page stays deleted, and its article with it.
        assert.strictEqual(earlierArticle, null);
      });
    });
  });
};
