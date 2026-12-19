import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { BodyBlock } from "../workspace/derive-item.ts";
import { ITEM_FIELD_CAPS } from "../items/item-field-caps.ts";
import { newIdSchema } from "../workspace/workspace-wire.ts";
import type { WorkspaceBlock } from "../workspace/workspace-nodes.ts";
import type { SavedView } from "../workspace/saved-views.ts";
import type { V1Client } from "../rpc/v1-contract.ts";
import { isOrpcError } from "../rpc/v1-errors.ts";
import { paragraph } from "./workspace-items.test-utils.ts";

type Workspace = V1Client["workspace"];

interface CellHost {
  readonly workspace: Workspace;
  readonly upload: (bytes: Uint8Array<ArrayBuffer>, mime: string) => Promise<string>;
  readonly runDue: () => Promise<void>;
}

type WithHost = (run: (host: CellHost) => Promise<void>) => Promise<void>;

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

  throw new Error("the call landed what the test expected it to refuse");
};

const codeOf = async (call: Promise<unknown>) => {
  const { code } = await refusalOf(call);

  return code;
};

interface Filing {
  readonly title?: string;
}

const laptopOn = (host: CellHost) => {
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
    await workspace.items.create(made);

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

export const cellConformance = (withHost: WithHost) => {
  const withLaptop = async (act: (laptop: Laptop) => Promise<void>) => {
    await withHost(async (host) => {
      await act(laptopOn(host));
    });
  };

  describe("what a client reads of a cell", () => {
    it("answers an item whole in reading order and its row without its body, one in Deleted too, and none it lacks", async () => {
      await withLaptop(async ({ workspace, newId, noteOf }) => {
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
    });

    it("searches the live side for an item's exact text in any case, with the passage that matched", async () => {
      await withLaptop(async ({ workspace, note }) => {
        const gone = await note(["A fox long gone."]);
        await workspace.items.delete({ ids: [gone] });
        const kept = await note(["The fox naps in the sun."]);
        await note(["The dog barks."]);

        const live = await workspace.listing.page({
          limit: 10,
          scope: { kind: "all" },
          words: "FOX",
        });

        assert.deepStrictEqual(
          live.items.map(({ id }) => id),
          [kept],
        );
        assert.match(live.items[0]?.snippet ?? "", /fox/u);
      });
    });

    it("searches Deleted for an item's exact text in any case, apart from the live side", async () => {
      await withLaptop(async ({ workspace, note }) => {
        const gone = await note(["A fox long gone."]);
        const dog = await note(["A dog long gone."]);
        await note(["The fox naps in the sun."]);
        await workspace.items.delete({ ids: [gone, dog] });

        const deleted = await workspace.listing.page({
          limit: 10,
          scope: { kind: "deleted" },
          words: "FOX",
        });

        assert.deepStrictEqual(
          deleted.items.map(({ id }) => id),
          [gone],
        );
        assert.match(deleted.items[0]?.snippet ?? "", /fox/u);
      });
    });
  });

  describe("what a screen writes of a cell beyond its ops", () => {
    it("mints an id as a device does for a link saved without one", async () => {
      await withLaptop(async ({ workspace }) => {
        const { created, item } = await workspace.items.saveLink({ url: "https://example.com/a" });
        assert.strictEqual(created, true);
        assert.strictEqual(newIdSchema.safeParse(item.id).success, true);
        const again = await workspace.items.saveLink({ url: "https://example.com/b" });
        assert.notStrictEqual(again.item.id, item.id);
      });
    });

    it("organizes: a folder by its id, a pin and a title", async () => {
      await withLaptop(async ({ workspace, newId, note }) => {
        const reading = newId();
        await workspace.items.create({
          blocks: [],
          id: reading,
          kind: "folder",
          parentId: null,
          savedAt: 1,
          title: "Reading",
        });
        const id = await note(["Plans for later."], { title: "Plans" });

        const { items } = await workspace.items.organize({
          parent: { id: reading },
          ids: [id],
          pinned: true,
          title: "Trip",
        });

        assert.strictEqual(items.length, 1);
        assert.partialDeepStrictEqual(items, [
          {
            parentId: reading,
            id,
            pinned: true,
            title: "Trip",
          },
        ]);
        const { fields: tripFields } = await workspace.items.get({ id });
        assert.partialDeepStrictEqual(tripFields, { parentId: reading, title: "Trip" });
      });
    });

    it("refuses an organize naming an item or a folder it lacks, landing none of it", async () => {
      await withLaptop(async ({ workspace, newId, note }) => {
        const id = await note(["Kept."], { title: "Kept" });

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
      });
    });

    it("makes a list with a status to group by, renames a property across what it holds, and refuses a list's settings on anything else", async () => {
      await withLaptop(async ({ workspace, newId }) => {
        const list = newId();

        const make = async (
          id: string,
          kind: "folder" | "list" | "note",
          parentId: string | null,
        ) =>
          await workspace.items.create({
            blocks: [],
            id,
            kind,
            parentId,
            savedAt: 1,
            title: kind,
          });

        const made = await make(list, "list", null);
        assert.partialDeepStrictEqual(made.item.fields.list, { groupBy: "Status" });
        const task = newId();
        await make(task, "note", list);
        await workspace.write({
          itemId: task,
          ops: [{ key: "Status", op: "property", value: "Done" }],
        });

        const renamed = await workspace.items.setList({
          id: list,
          list: {
            groupBy: "Stage",
            properties: [
              {
                name: "Stage",
                options: [{ name: "To do" }, { name: "Done" }],
                type: "select",
              },
              { name: "Link", type: "url" },
            ],
          },
          renames: [{ from: "Status", to: "Stage" }],
        });

        assert.strictEqual(renamed.item.fields.list?.groupBy, "Stage");
        assert.partialDeepStrictEqual(await workspace.items.get({ id: task }), {
          fields: { properties: { Stage: "Done" } },
        });

        const folder = newId();
        await make(folder, "folder", null);
        assert.strictEqual(
          await codeOf(
            workspace.items.setList({ id: folder, list: { groupBy: null, properties: [] } }),
          ),
          "CONFLICT",
        );
        assert.strictEqual(
          await codeOf(
            workspace.items.setList({ id: newId(), list: { groupBy: null, properties: [] } }),
          ),
          "NOT_FOUND",
        );
      });
    });

    it("deletes and restores items, naming the ids it could not change, and moves none already there", async () => {
      await withLaptop(async ({ workspace, newId, note }) => {
        const id = await note(["Soon gone."]);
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
    });

    it("leaves in Deleted an item whose address another item holds now, and says which", async () => {
      await withLaptop(async ({ workspace }) => {
        const url = "https://example.com/held";
        const { item: first } = await workspace.items.saveLink({ url });
        await workspace.items.delete({ ids: [first.id] });
        await workspace.items.saveLink({ url });
        assert.deepStrictEqual(await workspace.items.restore({ ids: [first.id] }), {
          addressHeld: [first.id],
          missing: [],
          restored: [],
        });
      });
    });

    it("empties Deleted for good, counts any other id missing, and never makes a purged id again", async () => {
      await withLaptop(async ({ workspace, newId, note, noteOf }) => {
        const made = noteOf(["Gone."]);
        await workspace.items.create(made);
        const kept = await note(["Kept."]);
        await workspace.items.delete({ ids: [made.id] });
        const stranger = newId();

        assert.deepStrictEqual(await workspace.items.purge({ ids: [made.id, kept, stranger] }), {
          missing: [kept, stranger],
          purged: [made.id],
        });
        assert.strictEqual(await codeOf(workspace.items.get({ id: made.id })), "NOT_FOUND");
        assert.strictEqual(await codeOf(workspace.items.row({ id: made.id })), "NOT_FOUND");
        assert.partialDeepStrictEqual(await workspace.listing.scopes(), { deleted: 0, total: 1 });
        assert.strictEqual(await codeOf(workspace.items.create(made)), "CONFLICT");
      });
    });

    it("reads a link's page again, and has no page to read for a note", async () => {
      await withLaptop(async ({ workspace, note }) => {
        const { item } = await workspace.items.saveLink({ url: "https://example.com/page" });
        const id = await note(["Mine."]);

        assert.partialDeepStrictEqual(await workspace.items.refresh({ id: item.id }), {
          item: { fields: { reading: { at: null, state: "pending" } }, id: item.id },
        });
        assert.strictEqual(await codeOf(workspace.items.refresh({ id })), "NOT_FOUND");
      });
    });

    it("answers a save of an address it holds with that item as it stands", async () => {
      await withLaptop(async ({ workspace, page }) => {
        const url = "https://example.com/fox";

        const first = await workspace.items.save(page(url, [paragraph("p1", "The fox jumps.")]));

        assert.strictEqual(first.created, true);

        const held = { created: false, item: first.item };
        assert.deepStrictEqual(
          await workspace.items.save(page(`${url}#top`, [paragraph("p2", "Now the fox naps.")])),
          held,
        );
        assert.deepStrictEqual(
          await workspace.items.saveLink({ note: "Read this one first.", url }),
          held,
        );
        const whole = await workspace.items.get({ id: first.item.id });
        assert.strictEqual(whole.blocks.length, 1);
        assert.partialDeepStrictEqual(whole.blocks, [{ block: { id: "p1" }, section: "article" }]);
      });
    });

    it("answers a save of a held address it has read with that item, though the save names a cover never sent up", async () => {
      await withLaptop(async ({ workspace, page }) => {
        const url = "https://example.com/read";
        const first = await workspace.items.save(page(url, [paragraph("p1", "The fox jumps.")]));

        assert.deepStrictEqual(
          await workspace.items.save({
            ...page(url, [paragraph("p2", "Now the fox naps.")]),
            coverSha: SHA,
          }),
          { created: false, item: first.item },
        );
      });
    });

    it("saves a page with its cover once the cover's bytes are up, and refuses one whose bytes never were", async () => {
      await withLaptop(async ({ workspace, page, upload }) => {
        const url = "https://example.com/covered";
        const read = page(url, [paragraph("p1", "The fox jumps.")]);
        assert.deepStrictEqual(await refusalOf(workspace.items.save({ ...read, coverSha: SHA })), {
          code: "BLOB_MISSING",
          data: { shas: [SHA] },
        });

        const cover = await upload(bytesOf("a cover"), PNG);
        assert.partialDeepStrictEqual(await workspace.items.save({ ...read, coverSha: cover }), {
          created: true,
          item: { fields: { coverSha: cover, url }, id: read.id },
        });
      });
    });

    it("lands a device's read with its cover on a held link waiting for its page, the cover's bytes checked as it lands", async () => {
      await withLaptop(async ({ workspace, page, upload }) => {
        const url = "https://example.com/covered-later";
        const stub = await workspace.items.saveLink({ url });
        const read = page(url, [paragraph("p1", "The fox jumps.")]);
        assert.deepStrictEqual(await refusalOf(workspace.items.save({ ...read, coverSha: SHA })), {
          code: "BLOB_MISSING",
          data: { shas: [SHA] },
        });
        assert.partialDeepStrictEqual(await workspace.items.row({ id: stub.item.id }), stub.item);

        const cover = await upload(bytesOf("a cover"), PNG);
        assert.partialDeepStrictEqual(await workspace.items.save({ ...read, coverSha: cover }), {
          created: false,
          item: { fields: { coverSha: cover, reading: { state: "read" } }, id: stub.item.id },
        });
      });
    });

    it("saves a page whose article shows a picture once the picture's bytes are up, new or on a held link, and refuses it before", async () => {
      await withLaptop(async ({ workspace, page, upload }) => {
        const url = "https://example.com/pictured";
        const unsent = [paragraph("p1", "The fox jumps."), pictureBlock("p2", SHA)];
        const missing = { code: "BLOB_MISSING", data: { shas: [SHA] } };
        assert.deepStrictEqual(await refusalOf(workspace.items.save(page(url, unsent))), missing);
        const stub = await workspace.items.saveLink({ url });
        assert.deepStrictEqual(await refusalOf(workspace.items.save(page(url, unsent))), missing);
        assert.partialDeepStrictEqual(await workspace.items.row({ id: stub.item.id }), stub.item);

        const sha = await upload(bytesOf("a picture on the page"), PNG);
        await workspace.items.save(page(url, [pictureBlock("p2", sha)]));
        const read = await workspace.items.get({ id: stub.item.id });
        assert.strictEqual(read.blocks.length, 1);
        assert.partialDeepStrictEqual(read, {
          blocks: [{ block: { id: "p2", sha }, section: "article" }],
          fields: { reading: { state: "read" } },
        });
      });
    });

    it("lands a device's read on a held link still waiting for its page, the name the person gave kept", async () => {
      await withLaptop(async ({ workspace, page }) => {
        const url = "https://example.com/saved-later";
        const stub = await workspace.items.saveLink({ title: "My name for it", url });
        assert.deepStrictEqual(await workspace.items.save(page(url, [])), {
          created: false,
          item: stub.item,
        });

        const landed = await workspace.items.save({
          ...page(url, [paragraph("p1", "The fox jumps.")]),
          facts: { ...FACTS, author: "A. Writer" },
          note: "Words the read brought.",
        });

        assert.partialDeepStrictEqual(landed, {
          created: false,
          item: {
            fields: {
              author: "A. Writer",
              reading: { state: "read" },
              title: "My name for it",
            },
            id: stub.item.id,
          },
        });
        const whole = await workspace.items.get({ id: stub.item.id });
        assert.strictEqual(whole.blocks.length, 1);
        assert.partialDeepStrictEqual(whole.blocks, [{ block: { id: "p1" }, section: "article" }]);

        assert.deepStrictEqual(
          await workspace.items.save(page(url, [paragraph("p2", "Now the fox naps.")])),
          { created: false, item: landed.item },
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

        assert.deepStrictEqual(await refusalOf(workspace.items.createFile(fileOf(SHA))), {
          code: "BLOB_MISSING",
          data: { shas: [SHA] },
        });

        const sha = await upload(bytesOf("a photo of the pier"), PNG);
        const made = fileOf(sha);
        await workspace.items.createFile(made);
        const filed = await workspace.items.get({ id: made.id });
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
            workspace.items.create({ ...unsent, blocks: [pictureOf(`${unsent.id}-0`, SHA)] }),
          ),
          { code: "BLOB_MISSING", data: { shas: [SHA] } },
        );

        const sha = await upload(bytesOf("a picture in a note"), PNG);
        const made = noteOf([]);
        await workspace.items.create({ ...made, blocks: [pictureOf(`${made.id}-0`, sha)] });
        const shown = await workspace.items.get({ id: made.id });
        assert.strictEqual(shown.blocks.length, 1);
        assert.partialDeepStrictEqual(shown, {
          blocks: [{ block: { id: `${made.id}-0`, sha, type: "img" }, section: "note" }],
        });
      });
    });

    it("saves a note's body that keeps the picture it shows, and refuses one adding a picture whose bytes never came up, naming that one alone", async () => {
      await withLaptop(async ({ workspace, noteOf, upload }) => {
        const sha = await upload(bytesOf("a picture kept"), PNG);
        const made = noteOf([]);
        const kept = pictureOf(`${made.id}-0`, sha);
        await workspace.items.create({ ...made, blocks: [kept] });

        const typed: BodyBlock = {
          block: paragraph(`${made.id}-1`, "Typed under it."),
          section: "note",
        };

        assert.partialDeepStrictEqual(
          await workspace.items.saveBody({ baseVersion: 1, blocks: [kept, typed], id: made.id }),
          { kind: "saved", version: 2 },
        );
        assert.deepStrictEqual(
          await refusalOf(
            workspace.items.saveBody({
              baseVersion: 2,
              blocks: [kept, typed, pictureOf(`${made.id}-2`, SHA)],
              id: made.id,
            }),
          ),
          { code: "BLOB_MISSING", data: { shas: [SHA] } },
        );
        assert.partialDeepStrictEqual(await workspace.items.get({ id: made.id }), {
          bodyVersion: 2,
        });
      });
    });

    it("refuses a landing past an item's caps, landing none of it", async () => {
      await withLaptop(async ({ workspace, note }) => {
        const id = await note(["Full."]);
        const before = await workspace.items.row({ id });

        assert.strictEqual(
          await codeOf(
            workspace.write({
              itemId: id,
              ops: [
                {
                  key: "notes",
                  op: "property",
                  value: "x".repeat(ITEM_FIELD_CAPS.propertiesBytes),
                },
              ],
            }),
          ),
          "PAYLOAD_TOO_LARGE",
        );
        assert.deepStrictEqual(await workspace.items.row({ id }), before);
      });
    });

    it("answers a resend by its op id with what the first call answered, and an id made twice without one as a conflict", async () => {
      await withLaptop(async ({ workspace, noteOf }) => {
        const made = noteOf(["Once."]);
        const first = await workspace.items.create({ ...made, opId: OP_ID });
        assert.deepStrictEqual(await workspace.items.create({ ...made, opId: OP_ID }), first);
        assert.strictEqual(await codeOf(workspace.items.create(made)), "CONFLICT");
        assert.partialDeepStrictEqual(await workspace.listing.scopes(), { total: 1 });
      });
    });
  });

  describe("what a cell finds by meaning", () => {
    it("names the items nearest an item, never itself or one deleted, once its jobs ran", async () => {
      await withLaptop(async ({ workspace, note, runDue }) => {
        const pools = await note(["Tidal pools hold anemones, starfish and periwinkles."]);
        const rocks = await note(["Starfish and anemones crowd the tidal rock pools at dawn."]);
        await note(["Quarterly budget spreadsheet for the office move."]);
        await runDue();

        const near = await workspace.items.related({ id: pools });
        assert.deepStrictEqual(
          near.items.map(({ id }) => id),
          [rocks],
        );

        await workspace.items.delete({ ids: [rocks] });
        assert.deepStrictEqual(await workspace.items.related({ id: pools }), { items: [] });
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
          meant.items.map(({ id }) => id),
          [pools],
        );
      });
    });
  });

  describe("a cell's saved views", () => {
    it("keeps views by name, a save of one id replacing it, a remove dropping it, and each tells a device the tree moved", async () => {
      await withLaptop(async ({ workspace }) => {
        const { head } = await workspace.changes({});

        const reading: SavedView = {
          id: idOf(901),
          name: "Reading",
          scope: { kind: "all" },
          words: "essay",
        };

        const pdfs: SavedView = {
          id: idOf(902),
          kinds: ["pdf"],
          name: "Papers",
          scope: { kind: "all" },
        };

        await workspace.views.save({ view: reading });
        await workspace.views.save({ view: pdfs });
        const saved = await workspace.listing.scopes();
        assert.deepStrictEqual(saved.views, [pdfs, reading]);
        assert.partialDeepStrictEqual(await workspace.changes({ after: head }), {
          moved: { tree: true },
        });

        const renamed: SavedView = { ...reading, name: "Essays" };
        await workspace.views.save({ view: renamed });
        await workspace.views.remove({ id: pdfs.id });
        const left = await workspace.listing.scopes();
        assert.deepStrictEqual(left.views, [renamed]);
      });
    });

    it("refuses a view past fifty", async () => {
      await withLaptop(async ({ workspace }) => {
        for (let at = 0; at < 50; at += 1) {
          await workspace.views.save({
            view: { id: idOf(1000 + at), name: `View ${String(at)}`, scope: { kind: "all" } },
          });
        }

        assert.strictEqual(
          await codeOf(
            workspace.views.save({
              view: { id: idOf(2000), name: "One more", scope: { kind: "all" } },
            }),
          ),
          "PAYLOAD_TOO_LARGE",
        );
      });
    });
  });

  describe("a sweep of a cell, read once its jobs ran", () => {
    it("organizes every item its scope lists but those left out", async () => {
      await withLaptop(async ({ workspace, newId, note, runDue }) => {
        const reading = newId();
        await workspace.items.create({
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
          await workspace.items.sweep({
            except: [kept],
            scope: { kind: "all" },
            verb: {
              parent: { id: reading },
              kind: "organize",
              pinned: true,
            },
          }),
          { items: 1, refused: [] },
        );
        await runDue();

        const { fields: sweptFields } = await workspace.items.get({ id: swept });
        assert.strictEqual(sweptFields.parentId, reading);
        assert.ok(Number.isFinite(sweptFields.pinnedAt));
        const { fields: keptFields } = await workspace.items.get({ id: kept });
        assert.partialDeepStrictEqual(keptFields, { parentId: null, pinnedAt: null });
      });
    });

    it("moves a scope to Deleted, back, and out of it for good, leaving in Deleted an item whose address another holds now", async () => {
      await withLaptop(async ({ workspace, note, page, runDue }) => {
        const kept = await note(["Left out."]);
        const swept = await note(["Swept."]);
        const url = "https://example.com/swept";
        const { item: first } = await workspace.items.save(page(url, [paragraph("p1", "First.")]));

        assert.deepStrictEqual(
          await workspace.items.sweep({
            except: [kept],
            scope: { kind: "all" },
            verb: { kind: "delete" },
          }),
          { items: 2, refused: [] },
        );
        await runDue();
        assert.partialDeepStrictEqual(await workspace.listing.scopes(), { deleted: 2, total: 1 });

        await workspace.items.save(page(url, [paragraph("p2", "Second.")]));
        assert.deepStrictEqual(
          await workspace.items.sweep({
            except: [],
            scope: { kind: "deleted" },
            verb: { kind: "restore" },
          }),
          { items: 2, refused: [first.id] },
        );
        await runDue();
        assert.partialDeepStrictEqual(await workspace.listing.scopes(), { deleted: 1, total: 3 });
        assert.partialDeepStrictEqual(await workspace.items.row({ id: swept }), {
          fields: { deletedAt: null },
        });

        assert.deepStrictEqual(
          await workspace.items.sweep({
            except: [],
            scope: { kind: "deleted" },
            verb: { kind: "purge" },
          }),
          { items: 1, refused: [] },
        );
        await runDue();
        assert.partialDeepStrictEqual(await workspace.listing.scopes(), { deleted: 0, total: 3 });
        assert.strictEqual(await codeOf(workspace.items.get({ id: first.id })), "NOT_FOUND");
      });
    });

    it("brings back, of the items it restores at one address, only the one deleted last", async () => {
      await withLaptop(async ({ workspace, newId, page, runDue }) => {
        const url = "https://example.com/twice";
        const [later, earlier] = [newId(), newId()];
        await workspace.items.save({
          ...page(url, [paragraph("p1", "First.")]),
          id: earlier,
          savedAt: SAVED_AT + 1,
        });
        await workspace.items.delete({ ids: [earlier] });
        await workspace.items.save({ ...page(url, [paragraph("p2", "Second.")]), id: later });
        await workspace.items.delete({ ids: [later] });

        assert.deepStrictEqual(
          await workspace.items.sweep({
            except: [],
            scope: { kind: "deleted" },
            verb: { kind: "restore" },
          }),
          { items: 2, refused: [earlier] },
        );
        await runDue();
        assert.partialDeepStrictEqual(await workspace.items.row({ id: later }), {
          fields: { deletedAt: null },
        });
        const earlierRow = await workspace.items.row({ id: earlier });
        assert.ok(Number.isFinite(earlierRow.fields.deletedAt));
      });
    });

    it("brings back, of the items a restore names at one address, only the one deleted last, whichever it names first", async () => {
      await withLaptop(async ({ workspace, newId, page }) => {
        const url = "https://example.com/named-twice";
        const [later, earlier] = [newId(), newId()];
        await workspace.items.save({ ...page(url, [paragraph("p1", "First.")]), id: earlier });
        await workspace.items.delete({ ids: [earlier] });
        await workspace.items.save({ ...page(url, [paragraph("p2", "Second.")]), id: later });
        await workspace.items.delete({ ids: [later] });

        assert.deepStrictEqual(await workspace.items.restore({ ids: [earlier, later] }), {
          addressHeld: [earlier],
          missing: [],
          restored: [later],
        });
      });
    });
  });
};
