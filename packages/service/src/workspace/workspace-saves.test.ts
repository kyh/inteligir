import { noteFixture, paragraph } from "@repo/contract/test-support/workspace-items.test-utils";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import { db } from "@repo/db/drizzle-client";
import { item, job, workspaceState } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, asc, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { env } from "../env.ts";
import { signUpUser, userIdOf } from "../test-support/auth-requests.test-utils.ts";
import { personalWorkspace, seedBlob, seedItem } from "../test-support/workspace.fixture.ts";
import { extensionHeaders, v1Link } from "../test-support/v1-link.test-utils.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";
import { notSettling } from "../test-support/settling-jobs.test-utils.ts";

const SAVED_AT = 1_700_000_000_000;
const PDF_SHA = "b".repeat(64);
const FACTS = { author: null, description: null, lang: null, published: null, site: null };

const newId = () => mintWorkspaceId(Date.now());

const TOO_DEEP_NOTE = `${"> ".repeat(12_000)}too deep`;

const NESTS_TOO_DEEP = {
  code: "PAYLOAD_TOO_LARGE",
  message:
    "That new text nests deeper than an item holds. Nest its lists and quotes fewer levels deep.",
};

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

const pageSave = (url: string, words = "The quick brown fox jumps over the lazy dog.") => ({
  article: [paragraph(`p-${newId()}`, words)],
  coverSha: null,
  facts: { ...FACTS, site: "example.com" },
  parentId: null,
  id: newId(),
  savedAt: SAVED_AT,
  title: "A page",
  url,
});

const fillJobs = async (accountId: string) =>
  await db
    .select({ attempts: job.attempts, id: job.id, kind: job.kind, payload: job.payload })
    .from(job)
    .where(and(eq(job.accountId, accountId), notSettling))
    .orderBy(asc(job.id));

const headOf = async (accountId: string) => {
  const [row] = await db
    .select({ head: workspaceState.head })
    .from(workspaceState)
    .where(eq(workspaceState.accountId, accountId));

  return row?.head ?? 0;
};

type Workspace = Awaited<ReturnType<typeof personalWorkspace>>["workspace"];

const bodyOf = async (workspace: Workspace, id: string) => {
  const { blocks } = await workspace.items.get({ id });

  return blocks.map(({ block, section }) => ({ children: block.children, section }));
};

const mention = (itemId: string, value: string) => ({
  children: [{ text: "" }],
  key: itemId,
  type: "mention",
  value,
});

dbSuite("saving a web address", () => {
  describe("a link to read later", () => {
    it("lands unread and asks for its reading in the same write, and a second save of its address answers it as it stands", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const url = "https://example.com/later/a-long-read";
      const saved = await workspace.items.saveLink({ url });
      assert.partialDeepStrictEqual(saved, {
        created: true,
        item: { fields: { kind: "link", reading: { at: null, state: "pending" }, url } },
      });
      assert.notStrictEqual(saved.item.card.title, "");
      assert.deepStrictEqual(await fillJobs(accountId), [
        {
          attempts: 0,
          id: `fill:${saved.item.id}`,
          kind: "fill",
          payload: { coverHint: null, itemId: saved.item.id, url },
        },
      ]);

      const head = await headOf(accountId);

      const again = await workspace.items.saveLink({
        note: "Nothing of this lands.",
        title: "Another name",
        url: `${url}#a-fragment`,
      });

      assert.deepStrictEqual(again, { created: false, item: saved.item });
      assert.strictEqual(await headOf(accountId), head);
      const jobs = await fillJobs(accountId);
      assert.strictEqual(jobs.length, 1);
    });

    it("keeps the words it was saved with as its note, files it by a folder's path and answers a resend by its op id", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const opId = newId();

      const input = {
        note: "For Tuesday, before the call.",
        parent: { path: "Work / Reading" },
        opId,
        title: "A long read",
        url: "https://example.com/words",
      };

      const saved = await workspace.items.saveLink(input);
      assert.partialDeepStrictEqual(saved.item.fields, { title: "A long read" });
      assert.notStrictEqual(saved.item.fields.parentId, null);
      assert.deepStrictEqual(await bodyOf(workspace, saved.item.id), [
        { children: [{ text: "For Tuesday, before the call." }], section: "note" },
      ]);
      assert.deepStrictEqual(await workspace.items.saveLink(input), saved);

      const items = await db
        .select({ id: item.id })
        .from(item)
        .where(and(eq(item.accountId, accountId), eq(item.kind, "link")));

      assert.strictEqual(items.length, 1);
    });

    it("refuses an id another item holds as a conflict, a folder it lacks and words nested too deep", async () => {
      const { workspace } = await personalWorkspace();
      const { item: held } = await workspace.items.saveLink({ url: "https://example.com/held" });
      assert.deepStrictEqual(
        await refusalOf(workspace.items.saveLink({ id: held.id, url: "https://example.com/else" })),
        { code: "CONFLICT", data: undefined, defined: true },
      );
      assert.partialDeepStrictEqual(
        await refusalOf(
          workspace.items.saveLink({ parent: { id: newId() }, url: "https://example.com/filed" }),
        ),
        { code: "NOT_FOUND", defined: true },
      );
      await assert.rejects(
        workspace.items.saveLink({ note: TOO_DEEP_NOTE, url: "https://example.com/deep" }),
        { ...NESTS_TOO_DEEP, defined: true },
      );
    });

    it("keeps its reading's tries through an edit while it waits, and starts them over on asking again", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const saved = await workspace.items.saveLink({ url: "https://example.com/waiting" });
      await db.update(job).set({ attempts: 3 }).where(eq(job.accountId, accountId));
      await workspace.items.organize({ ids: [saved.item.id], pinned: true });
      assert.partialDeepStrictEqual(await fillJobs(accountId), [
        { attempts: 3, id: `fill:${saved.item.id}` },
      ]);

      await workspace.items.refresh({ id: saved.item.id });
      assert.partialDeepStrictEqual(await fillJobs(accountId), [
        { attempts: 0, id: `fill:${saved.item.id}` },
      ]);
    });

    it("asks for its reading again when it comes back from Deleted still waiting, and not once read", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const saved = await workspace.items.saveLink({ url: "https://example.com/restored" });
      await db.delete(job).where(eq(job.accountId, accountId));
      await workspace.items.delete({ ids: [saved.item.id] });
      assert.deepStrictEqual(await fillJobs(accountId), []);
      await workspace.items.restore({ ids: [saved.item.id] });
      const savedJobs = await fillJobs(accountId);
      assert.strictEqual(savedJobs.length, 1);
      assert.partialDeepStrictEqual(savedJobs, [{ id: `fill:${saved.item.id}` }]);

      const read = await workspace.items.save(pageSave("https://example.com/read"));
      await workspace.items.delete({ ids: [read.item.id] });
      await workspace.items.restore({ ids: [read.item.id] });
      const jobs = await fillJobs(accountId);
      assert.strictEqual(jobs.length, 1);
    });
  });

  describe("a page a device read", () => {
    it("lands read, the words it was saved with its note and its article after", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const page = { ...pageSave("https://example.com/page"), note: "Worth a second look." };
      const saved = await workspace.items.save(page);
      assert.partialDeepStrictEqual(saved, {
        created: true,
        item: { fields: { reading: { state: "read" }, site: "example.com", title: "A page" } },
      });
      assert.deepStrictEqual(await bodyOf(workspace, saved.item.id), [
        { children: [{ text: "Worth a second look." }], section: "note" },
        {
          children: [{ text: "The quick brown fox jumps over the lazy dog." }],
          section: "article",
        },
      ]);
      assert.deepStrictEqual(await fillJobs(accountId), []);
    });

    it("refuses words nested too deep as that, landing no item", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const head = await headOf(accountId);
      await assert.rejects(
        workspace.items.save({ ...pageSave("https://example.com/deep-page"), note: TOO_DEEP_NOTE }),
        { ...NESTS_TOO_DEEP, defined: true },
      );
      assert.strictEqual(await headOf(accountId), head);
    });

    it("lands on a held link still waiting or whose reading failed, after its note, and on none already read", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const url = "https://example.com/waiting";
      const stub = await workspace.items.saveLink({ note: "For Tuesday.", url });
      const landed = await workspace.items.save(pageSave(url));
      assert.partialDeepStrictEqual(landed, {
        created: false,
        item: { fields: { reading: { state: "read" }, title: "A page" }, id: stub.item.id },
      });
      assert.deepStrictEqual(await bodyOf(workspace, stub.item.id), [
        { children: [{ text: "For Tuesday." }], section: "note" },
        {
          children: [{ text: "The quick brown fox jumps over the lazy dog." }],
          section: "article",
        },
      ]);
      const reread = await workspace.items.save(pageSave(url, "Another article altogether."));
      assert.deepStrictEqual(reread, { created: false, item: landed.item });

      const failed = await seedItem(accountId, {
        fields: noteFixture({
          kind: "link",
          reading: { at: null, error: "The site refused the read.", state: "failed" },
          title: "A refusing site",
          url: "https://example.com/refuses",
        }),
      });

      const retried = await workspace.items.save(pageSave("https://example.com/refuses"));
      assert.partialDeepStrictEqual(retried, {
        created: false,
        item: { fields: { reading: { state: "read" }, title: "A refusing site" }, id: failed.id },
      });
    });

    it("is read again on asking, waiting with its article and when it was read kept, once under its op id, and a note has no page to read", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const read = await workspace.items.save(pageSave("https://example.com/again"));
      const readAt = read.item.fields.reading.state === "read" ? read.item.fields.reading.at : -1;
      const opId = newId();
      const refreshed = await workspace.items.refresh({ id: read.item.id, opId });
      assert.partialDeepStrictEqual(refreshed, {
        item: { fields: { reading: { at: readAt, state: "pending" } }, id: read.item.id },
      });
      assert.deepStrictEqual(await bodyOf(workspace, read.item.id), [
        {
          children: [{ text: "The quick brown fox jumps over the lazy dog." }],
          section: "article",
        },
      ]);
      const againJobs = await fillJobs(accountId);
      assert.strictEqual(againJobs.length, 1);
      assert.partialDeepStrictEqual(againJobs, [
        { id: `fill:${read.item.id}`, kind: "fill", payload: { url: "https://example.com/again" } },
      ]);
      const head = await headOf(accountId);
      assert.deepStrictEqual(await workspace.items.refresh({ id: read.item.id, opId }), refreshed);
      assert.strictEqual(await headOf(accountId), head);

      const note = await workspace.items.createNote({ markdown: "Mine.", title: "A note" });
      assert.partialDeepStrictEqual(
        await refusalOf(workspace.items.refresh({ id: note.item.id })),
        {
          code: "NOT_FOUND",
          defined: true,
        },
      );
      assert.partialDeepStrictEqual(await refusalOf(workspace.items.refresh({ id: newId() })), {
        code: "NOT_FOUND",
      });
    });
  });

  it("links a [[Title]] in a save's words to the one live item filed under it, in any case or form, by its title or an alias", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const titled = await seedItem(accountId, { fields: noteFixture({ title: "Existing Title" }) });

    const aliased = await seedItem(accountId, {
      fields: noteFixture({ aliases: ["Nick"], title: "Named otherwise" }),
    });

    const accented = await seedItem(accountId, { fields: noteFixture({ title: "Café" }) });
    await seedItem(accountId, { fields: noteFixture({ title: "Twice" }) });
    await seedItem(accountId, { fields: noteFixture({ aliases: ["twice"], title: "Again" }) });

    const deleted = await seedItem(accountId, {
      fields: noteFixture({ deletedAt: SAVED_AT, title: "Gone" }),
    });

    await seedBlob(accountId, PDF_SHA, { mime: "application/pdf" });

    const words = [
      "[[existing title]], [[NICK]], [[Café]], [[Twice]], [[Gone]] and [[Missing]].",
      `[Its old name](mention:${deleted.id})`,
      `![[assets/${PDF_SHA}/report.pdf]]`,
    ].join("\n\n");

    const saved = await workspace.items.saveLink({ note: words, url: "https://example.com/links" });
    const { blocks } = await workspace.items.get({ id: saved.item.id });
    assert.deepStrictEqual(
      blocks.map(({ block }) => block.children),
      [
        [
          mention(titled.id, "Existing Title"),
          { text: ", " },
          mention(aliased.id, "Named otherwise"),
          { text: ", " },
          mention(accented.id, "Café"),
          { text: ", [[Twice]], [[Gone]] and [[Missing]]." },
        ],
        [mention(deleted.id, "Gone")],
        [{ text: "" }],
      ],
    );
    assert.partialDeepStrictEqual(blocks[2]?.block, {
      name: "report.pdf",
      sha: PDF_SHA,
      type: "file",
    });
  });

  describe("the workspace's room", () => {
    it("refuses only a new item past the cap, saying what its files and bodies hold, and lets a full workspace tidy", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const { item: held } = await workspace.items.saveLink({ url: "https://example.com/kept" });
      const bytesCap = env.WORKSPACE_STORAGE_CAP_BYTES;
      await seedBlob(accountId, PDF_SHA, { bytes: bytesCap - 4, mime: "application/pdf" });
      await workspace.items.saveLink({ url: "https://example.com/the-last-one" });

      for (const refused of [
        async () => await workspace.items.saveLink({ url: "https://example.com/one-more" }),
        async () => await workspace.items.save(pageSave("https://example.com/a-page-more")),
        async () =>
          await workspace.items.create({
            blocks: [],
            parentId: null,
            id: newId(),
            savedAt: SAVED_AT,
            title: "One more",
          }),
      ]) {
        assert.deepStrictEqual(await refusalOf(refused()), {
          code: "QUOTA",
          data: { bytesCap, bytesUsed: bytesCap },
          defined: true,
        });
      }

      await workspace.items.organize({ ids: [held.id], pinned: true });
      await workspace.write({
        itemId: held.id,
        ops: [{ key: "notes", op: "property", value: "y".repeat(8 * 1024) }],
      });
      await workspace.items.delete({ ids: [held.id] });
      await workspace.items.restore({ ids: [held.id] });
      assert.partialDeepStrictEqual(
        await workspace.items.saveLink({ url: "https://example.com/kept" }),
        { created: false, item: { id: held.id } },
      );
    });
  });

  it("saves a link through /v1/rpc as the extension sends it", async () => {
    const { cookie } = await signUpUser("workspace-save-link@example.test");
    const extension = v1Link(extensionHeaders(cookie));
    const saved = await extension.workspace.items.saveLink({ url: "https://example.com/" });
    assert.partialDeepStrictEqual(saved, {
      created: true,
      item: { fields: { reading: { state: "pending" } } },
    });
    const phoneJobs = await fillJobs(await userIdOf(cookie));
    assert.strictEqual(phoneJobs.length, 1);
    assert.partialDeepStrictEqual(phoneJobs, [{ id: `fill:${saved.item.id}`, kind: "fill" }]);
  });
});
