import { noteFixture, paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import { db } from "@repo/db/drizzle-client";
import { file, job, workspaceState } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, asc, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { env } from "../env.ts";
import { signUpUser, userIdOf } from "../test-support/auth-requests.test-utils.ts";
import { personalWorkspace, seedBlob, seedFile } from "../test-support/workspace.fixture.ts";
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
    "That new text nests deeper than a file holds. Nest its lists and quotes fewer levels deep.",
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

  throw new Error("the call wrote what the test expected it to refuse");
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
  const { blocks } = await workspace.files.get({ id });

  return blocks.map(({ block, section }) => ({ children: block.children, section }));
};

// A saved web page keeps its article as the note it owns.
const articleBodyOf = async (workspace: Workspace, ownerId: string) => {
  const { files } = await workspace.files.attachments({ id: ownerId });
  const [article, ...more] = files.filter(({ kind }) => kind === "md");
  assert.deepStrictEqual(more, []);

  return article === undefined ? null : await bodyOf(workspace, article.id);
};

const mention = (fileId: string, value: string) => ({
  children: [{ text: "" }],
  key: fileId,
  type: "mention",
  value,
});

dbSuite("saving a web address", () => {
  describe("a link to read later", () => {
    it("lands unread and asks for its reading in the same write, and a second save of its address answers it as it stands", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const url = "https://example.com/later/a-long-read";
      const saved = await workspace.files.saveLink({ url });
      assert.partialDeepStrictEqual(saved, {
        created: true,
        file: { fields: { kind: "url", reading: { at: null, state: "pending" }, url } },
      });
      assert.notStrictEqual(saved.file.card.title, "");
      assert.deepStrictEqual(await fillJobs(accountId), [
        {
          attempts: 0,
          id: `fill:${saved.file.id}`,
          kind: "fill",
          payload: { coverHint: null, fileId: saved.file.id, url },
        },
      ]);

      const head = await headOf(accountId);

      const again = await workspace.files.saveLink({
        note: "Nothing of this lands.",
        title: "Another name",
        url: `${url}#a-fragment`,
      });

      assert.deepStrictEqual(again, { created: false, file: saved.file });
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

      const saved = await workspace.files.saveLink(input);
      assert.partialDeepStrictEqual(saved.file.fields, { title: "A long read" });
      assert.notStrictEqual(saved.file.fields.parentId, null);
      assert.deepStrictEqual(await bodyOf(workspace, saved.file.id), [
        { children: [{ text: "For Tuesday, before the call." }], section: "note" },
      ]);
      assert.deepStrictEqual(await workspace.files.saveLink(input), saved);

      const files = await db
        .select({ id: file.id })
        .from(file)
        .where(and(eq(file.accountId, accountId), eq(file.kind, "url")));

      assert.strictEqual(files.length, 1);
    });

    it("refuses an id another file holds as a conflict, a folder it lacks and words nested too deep", async () => {
      const { workspace } = await personalWorkspace();
      const { file: held } = await workspace.files.saveLink({ url: "https://example.com/held" });
      assert.deepStrictEqual(
        await refusalOf(workspace.files.saveLink({ id: held.id, url: "https://example.com/else" })),
        { code: "CONFLICT", data: undefined, defined: true },
      );
      assert.partialDeepStrictEqual(
        await refusalOf(
          workspace.files.saveLink({ parent: { id: newId() }, url: "https://example.com/filed" }),
        ),
        { code: "NOT_FOUND", defined: true },
      );
      await assert.rejects(
        workspace.files.saveLink({ note: TOO_DEEP_NOTE, url: "https://example.com/deep" }),
        { ...NESTS_TOO_DEEP, defined: true },
      );
    });

    it("keeps its reading's tries through an edit while it waits, and starts them over on asking again", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const saved = await workspace.files.saveLink({ url: "https://example.com/waiting" });
      await db.update(job).set({ attempts: 3 }).where(eq(job.accountId, accountId));
      await workspace.files.organize({ ids: [saved.file.id], pinned: true });
      assert.partialDeepStrictEqual(await fillJobs(accountId), [
        { attempts: 3, id: `fill:${saved.file.id}` },
      ]);

      await workspace.files.refresh({ id: saved.file.id });
      assert.partialDeepStrictEqual(await fillJobs(accountId), [
        { attempts: 0, id: `fill:${saved.file.id}` },
      ]);
    });

    it("asks for its reading again when it comes back from Deleted still waiting, and not once read", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const saved = await workspace.files.saveLink({ url: "https://example.com/restored" });
      await db.delete(job).where(eq(job.accountId, accountId));
      await workspace.files.delete({ ids: [saved.file.id] });
      assert.deepStrictEqual(await fillJobs(accountId), []);
      await workspace.files.restore({ ids: [saved.file.id] });
      const savedJobs = await fillJobs(accountId);
      assert.strictEqual(savedJobs.length, 1);
      assert.partialDeepStrictEqual(savedJobs, [{ id: `fill:${saved.file.id}` }]);

      const read = await workspace.files.save(pageSave("https://example.com/read"));
      await workspace.files.delete({ ids: [read.file.id] });
      await workspace.files.restore({ ids: [read.file.id] });
      const jobs = await fillJobs(accountId);
      assert.strictEqual(jobs.length, 1);
    });
  });

  describe("a page a device read", () => {
    it("lands read, the words it was saved with its note and its article as the note it owns", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const page = { ...pageSave("https://example.com/page"), note: "Worth a second look." };
      const saved = await workspace.files.save(page);
      assert.partialDeepStrictEqual(saved, {
        created: true,
        file: { fields: { reading: { state: "read" }, site: "example.com", title: "A page" } },
      });
      assert.deepStrictEqual(await bodyOf(workspace, saved.file.id), [
        { children: [{ text: "Worth a second look." }], section: "note" },
      ]);
      assert.deepStrictEqual(await articleBodyOf(workspace, saved.file.id), [
        { children: [{ text: "The quick brown fox jumps over the lazy dog." }], section: "note" },
      ]);
      assert.deepStrictEqual(await fillJobs(accountId), []);
    });

    it("refuses words nested too deep as that, making no file", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const head = await headOf(accountId);
      await assert.rejects(
        workspace.files.save({ ...pageSave("https://example.com/deep-page"), note: TOO_DEEP_NOTE }),
        { ...NESTS_TOO_DEEP, defined: true },
      );
      assert.strictEqual(await headOf(accountId), head);
    });

    it("lands on a held link still waiting or whose reading failed, its note kept, and on none already read", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const url = "https://example.com/waiting";
      const stub = await workspace.files.saveLink({ note: "For Tuesday.", url });
      const written = await workspace.files.save(pageSave(url));
      assert.partialDeepStrictEqual(written, {
        created: false,
        file: { fields: { reading: { state: "read" }, title: "A page" }, id: stub.file.id },
      });
      assert.deepStrictEqual(await bodyOf(workspace, stub.file.id), [
        { children: [{ text: "For Tuesday." }], section: "note" },
      ]);

      const fox = [
        { children: [{ text: "The quick brown fox jumps over the lazy dog." }], section: "note" },
      ];

      assert.deepStrictEqual(await articleBodyOf(workspace, stub.file.id), fox);

      const reread = await workspace.files.save(pageSave(url, "Another article altogether."));
      assert.deepStrictEqual(reread, { created: false, file: written.file });
      assert.deepStrictEqual(await articleBodyOf(workspace, stub.file.id), fox);

      const failed = await seedFile(accountId, {
        fields: noteFixture({
          kind: "url",
          reading: { at: null, error: "The site refused the read.", state: "failed" },
          title: "A refusing site",
          url: "https://example.com/refuses",
        }),
      });

      const retried = await workspace.files.save(pageSave("https://example.com/refuses"));
      assert.partialDeepStrictEqual(retried, {
        created: false,
        file: { fields: { reading: { state: "read" }, title: "A refusing site" }, id: failed.id },
      });
    });

    it("is read again on asking, waiting with its article and when it was read kept, once under its op id, and a note has no page to read", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const read = await workspace.files.save(pageSave("https://example.com/again"));
      const readAt = read.file.fields.reading.state === "read" ? read.file.fields.reading.at : -1;
      const opId = newId();
      const refreshed = await workspace.files.refresh({ id: read.file.id, opId });
      assert.partialDeepStrictEqual(refreshed, {
        file: { fields: { reading: { at: readAt, state: "pending" } }, id: read.file.id },
      });
      assert.deepStrictEqual(await articleBodyOf(workspace, read.file.id), [
        { children: [{ text: "The quick brown fox jumps over the lazy dog." }], section: "note" },
      ]);
      const againJobs = await fillJobs(accountId);
      assert.strictEqual(againJobs.length, 1);
      assert.partialDeepStrictEqual(againJobs, [
        { id: `fill:${read.file.id}`, kind: "fill", payload: { url: "https://example.com/again" } },
      ]);
      const head = await headOf(accountId);
      assert.deepStrictEqual(await workspace.files.refresh({ id: read.file.id, opId }), refreshed);
      assert.strictEqual(await headOf(accountId), head);

      const note = await workspace.files.createNote({ markdown: "Mine.", title: "A note" });
      assert.partialDeepStrictEqual(
        await refusalOf(workspace.files.refresh({ id: note.file.id })),
        {
          code: "NOT_FOUND",
          defined: true,
        },
      );
      assert.partialDeepStrictEqual(await refusalOf(workspace.files.refresh({ id: newId() })), {
        code: "NOT_FOUND",
      });
    });
  });

  it("links a [[Title]] in a save's words to the one live file filed under it, in any case or form, by its title or an alias", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const titled = await seedFile(accountId, { fields: noteFixture({ title: "Existing Title" }) });

    const aliased = await seedFile(accountId, {
      fields: noteFixture({ aliases: ["Nick"], title: "Named otherwise" }),
    });

    const accented = await seedFile(accountId, { fields: noteFixture({ title: "Café" }) });
    await seedFile(accountId, { fields: noteFixture({ title: "Twice" }) });
    await seedFile(accountId, { fields: noteFixture({ aliases: ["twice"], title: "Again" }) });

    const deleted = await seedFile(accountId, {
      fields: noteFixture({ deletedAt: SAVED_AT, title: "Gone" }),
    });

    await seedBlob(accountId, PDF_SHA, { mime: "application/pdf" });

    const words = [
      "[[existing title]], [[NICK]], [[Café]], [[Twice]], [[Gone]] and [[Missing]].",
      `[Its old name](mention:${deleted.id})`,
      `![[assets/${PDF_SHA}/report.pdf]]`,
    ].join("\n\n");

    const saved = await workspace.files.saveLink({ note: words, url: "https://example.com/links" });
    const { blocks } = await workspace.files.get({ id: saved.file.id });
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
    it("refuses only a new file past the cap, saying what its files and bodies hold, and lets a full workspace tidy", async () => {
      const { accountId, workspace } = await personalWorkspace();
      const { file: held } = await workspace.files.saveLink({ url: "https://example.com/kept" });
      const bytesCap = env.WORKSPACE_STORAGE_CAP_BYTES;
      await seedBlob(accountId, PDF_SHA, { bytes: bytesCap - 4, mime: "application/pdf" });
      await workspace.files.saveLink({ url: "https://example.com/the-last-one" });

      for (const refused of [
        async () => await workspace.files.saveLink({ url: "https://example.com/one-more" }),
        async () => await workspace.files.save(pageSave("https://example.com/a-page-more")),
        async () =>
          await workspace.files.create({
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

      await workspace.files.organize({ ids: [held.id], pinned: true });
      await workspace.write({
        fileId: held.id,
        ops: [{ key: "notes", op: "property", value: "y".repeat(8 * 1024) }],
      });
      await workspace.files.delete({ ids: [held.id] });
      await workspace.files.restore({ ids: [held.id] });
      assert.partialDeepStrictEqual(
        await workspace.files.saveLink({ url: "https://example.com/kept" }),
        { created: false, file: { id: held.id } },
      );
    });
  });

  it("saves a link through /v1/rpc as the extension sends it", async () => {
    const { cookie } = await signUpUser("workspace-save-link@example.test");
    const extension = v1Link(extensionHeaders(cookie));
    const saved = await extension.workspace.files.saveLink({ url: "https://example.com/" });
    assert.partialDeepStrictEqual(saved, {
      created: true,
      file: { fields: { reading: { state: "pending" } } },
    });
    const phoneJobs = await fillJobs(await userIdOf(cookie));
    assert.strictEqual(phoneJobs.length, 1);
    assert.partialDeepStrictEqual(phoneJobs, [{ id: `fill:${saved.file.id}`, kind: "fill" }]);
  });
});
