import { randomUUID } from "node:crypto";

import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { stubFields } from "@repo/contract/workspace/file-makes";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import { fileReadSchema } from "@repo/contract/workspace/workspace-wire";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import { noteFixture, paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { personalWorkspace, seedFile } from "../test-support/workspace.fixture.ts";

const SAVED_AT = Date.UTC(2026, 9, 1);

const lines: (...texts: string[]) => BodyBlock[] = (...texts: string[]) =>
  texts.map((text, at) => ({ block: paragraph(`p${String(at)}`, text), section: "note" }));

const linkTo = (id: string, title: string, key: string) => {
  const block: WorkspaceBlock = {
    children: [
      { text: "See " },
      { children: [{ text: "" }], key: id, type: "mention", value: title },
      { text: "." },
    ],
    id: key,
    type: "p",
  };

  return { block, section: "note" } satisfies BodyBlock;
};

const codeOf = async (call: Promise<unknown>) => {
  try {
    await call;
  } catch (error) {
    if (isOrpcError(error)) {
      return error.code;
    }

    throw error;
  }

  throw new Error("the call answered what the test expected it to refuse");
};

dbSuite("what the workspace answers a read of one file", () => {
  it("reads a file back as markdown a page of blocks at a time, and none another account holds", async () => {
    const { accountId, workspace } = await personalWorkspace();

    const { id } = await seedFile(accountId, {
      blocks: lines("First line.", "Second line.", "Third line."),
      fields: noteFixture({ savedAt: SAVED_AT, title: "Three lines" }),
    });

    const whole = await workspace.files.read({ id });
    assert.deepStrictEqual(whole.view, {
      from: 0,
      markdown: "First line.\n\nSecond line.\n\nThird line.\n",
      to: 3,
      total: 3,
    });
    assert.partialDeepStrictEqual(whole.fields, {
      deletedAt: null,
      kind: "md",
      savedAt: new Date(SAVED_AT).toISOString(),
      title: "Three lines",
    });
    assert.strictEqual(whole.fields.aliases, undefined);

    const page = await workspace.files.read({ count: 1, from: 1, id });
    assert.deepStrictEqual(page.view, { from: 1, markdown: "Second line.\n", to: 2, total: 3 });
    const detailed = await workspace.files.read({ id, responseFormat: "detailed" });
    assert.partialDeepStrictEqual(detailed.fields, { aliases: [], properties: {} });
    assert.deepStrictEqual(detailed.view.blockIds, ["p0", "p1", "p2"]);
    assert.strictEqual(await codeOf(workspace.files.read({ id: randomUUID() })), "NOT_FOUND");
    const { workspace: stranger } = await personalWorkspace();
    assert.strictEqual(await codeOf(stranger.files.read({ id })), "NOT_FOUND");
  });

  it("ends a page before the block that would carry it past what one read carries, one block alone its own page", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const long = "word ".repeat(1200).trim();

    const { id } = await seedFile(accountId, {
      blocks: lines(long, long, long, long),
      fields: noteFixture({ title: "Long" }),
    });

    const first = await workspace.files.read({ id });
    assert.partialDeepStrictEqual(first.view, { from: 0, to: 2, total: 4 });
    assert.strictEqual(first.view.markdown, `${long}\n\n${long}\n`);
    assert.partialDeepStrictEqual(await workspace.files.read({ from: 2, id }), {
      view: { from: 2, to: 4 },
    });
    const longest = "word ".repeat(4000).trim();

    const alone = await seedFile(accountId, {
      blocks: lines(longest, "After it."),
      fields: noteFixture({ title: "Longest" }),
    });

    assert.partialDeepStrictEqual(await workspace.files.read({ id: alone.id }), {
      view: { from: 0, markdown: `${longest}\n`, to: 1, total: 2 },
    });
  });

  it("reads a file in Deleted with when it went there", async () => {
    const { accountId, workspace } = await personalWorkspace();

    const { id } = await seedFile(accountId, {
      blocks: lines("Soon gone."),
      fields: noteFixture({ deletedAt: SAVED_AT + 1 }),
    });

    assert.partialDeepStrictEqual(await workspace.files.read({ id }), {
      fields: { deletedAt: new Date(SAVED_AT + 1).toISOString() },
    });
  });

  it("says where a link's reading stands, when it was read or tried as an instant", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const iso = new Date(SAVED_AT + 1).toISOString();

    const readings: [WorkspaceFileFields["reading"], unknown][] = [
      [{ state: "none" }, { state: "none" }],
      [
        { at: null, state: "pending" },
        { at: null, state: "pending" },
      ],
      [
        { at: SAVED_AT + 1, state: "pending" },
        { at: iso, state: "pending" },
      ],
      [
        { at: SAVED_AT + 1, state: "read" },
        { at: iso, state: "read" },
      ],
      [
        { at: null, error: "Timed out.", state: "failed" },
        { at: null, error: "Timed out.", state: "failed" },
      ],
    ];

    for (const [reading, read] of readings) {
      const fields = stubFields({
        parentId: null,
        savedAt: SAVED_AT,
        url: `https://example.com/${randomUUID()}`,
      });

      const { id } = await seedFile(accountId, { fields: { ...fields, reading } });
      const answer = await workspace.files.read({ id });
      assert.deepStrictEqual(fileReadSchema.parse(answer).fields.reading, read);
    }
  });

  it("writes a file link under its file's title as it stands, and names the files linking in and out", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const renamed = await seedFile(accountId, { fields: noteFixture({ title: "New name" }) });

    const gone = await seedFile(accountId, {
      fields: noteFixture({ deletedAt: SAVED_AT, title: "Binned" }),
    });

    const page = await seedFile(accountId, {
      fields: noteFixture({ kind: "url", title: "", url: "https://example.com/a" }),
    });

    const id = randomUUID();
    const purged = randomUUID();
    await seedFile(accountId, {
      blocks: [
        linkTo(renamed.id, "Old name", "p1"),
        linkTo(gone.id, "Binned once", "p2"),
        linkTo(purged, "Purged", "p3"),
        linkTo(id, "Myself", "p4"),
      ],
      fields: noteFixture({ title: "Hub" }),
      id,
    });

    const into = await seedFile(accountId, {
      blocks: [linkTo(id, "Hub", "p1")],
      fields: noteFixture({ title: "Alpha" }),
    });

    const byAddress = await seedFile(accountId, {
      blocks: [
        {
          block: {
            children: [
              { children: [{ text: "the page" }], type: "a", url: "https://example.com/a" },
            ],
            id: "p1",
            type: "p",
          },
          section: "note",
        },
      ],
      fields: noteFixture({ title: "Beta" }),
    });

    const hub = await workspace.files.read({ id });
    assert.strictEqual(
      hub.view.markdown,
      `See [New name](mention:${renamed.id}).\n\nSee [Binned](mention:${gone.id}).\n\n` +
        `See [Purged](mention:${purged}).\n\nSee [Hub](mention:${id}).\n`,
    );
    assert.deepStrictEqual(hub.links, {
      in: [{ id: into.id, title: "Alpha" }],
      out: [{ id: renamed.id, title: "New name" }],
    });
    assert.partialDeepStrictEqual(await workspace.files.read({ id: page.id }), {
      links: { in: [{ id: byAddress.id, title: "Beta" }], out: [] },
    });
  });

  it("answers an agent's search with each hit's passage, its title when nothing else holds the words, cut short when concise", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const line = `A heron stood${" and then".repeat(40)}`;

    const { id } = await seedFile(accountId, {
      blocks: lines(line),
      fields: noteFixture({ savedAt: SAVED_AT, title: "Birds" }),
    });

    const title = `Herons ${"of the marsh ".repeat(20).trim()}`;

    const titled = await seedFile(accountId, {
      blocks: lines("Nothing here."),
      fields: noteFixture({ savedAt: SAVED_AT - 3 * 24 * 60 * 60 * 1000, title }),
    });

    const recent = await workspace.search({ query: "heron", savedAfter: "2026-10-01" });
    assert.deepStrictEqual(recent.hits, [
      {
        id,
        kind: "md",
        savedAt: new Date(SAVED_AT).toISOString(),
        snippet: `${line.slice(0, 87)}…`,
        title: "Birds",
        url: null,
      },
    ]);
    const older = await workspace.search({ query: "heron", savedBefore: "2026-09-30" });
    assert.strictEqual(older.hits.length, 1);
    assert.partialDeepStrictEqual(older.hits, [{ id: titled.id, snippet: title.slice(0, 160) }]);

    const detailed = await workspace.search({
      query: "heron",
      responseFormat: "detailed",
      savedBefore: "2026-09-30",
    });

    assert.strictEqual(detailed.hits.length, 1);
    assert.partialDeepStrictEqual(detailed.hits, [{ id: titled.id, snippet: title }]);
  });
});
