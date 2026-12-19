import { randomUUID } from "node:crypto";

import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { BODY_MAX_BYTES } from "@repo/contract/workspace/workspace-wire";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import { paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { db } from "@repo/db/drizzle-client";
import { fileSearch } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";

import { signUpUser } from "../test-support/auth-requests.test-utils.ts";
import { personalWorkspace, seedBlob } from "../test-support/workspace.fixture.ts";
import { pageHeaders, v1Link } from "../test-support/v1-link.test-utils.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";

const SAVED_AT = 1_700_000_000_000;
const SHA = "b".repeat(64);

const line = (text: string) =>
  ({
    block: paragraph(randomUUID(), text),
    section: "note",
  }) satisfies BodyBlock;

const noteOf = (blocks: readonly BodyBlock[]) => ({
  blocks: [...blocks],
  parentId: null,
  id: mintWorkspaceId(Date.now()),
  savedAt: SAVED_AT,
  title: "Plans",
});

const codeOf = async (call: Promise<unknown>) => {
  try {
    await call;
  } catch (error) {
    if (isOrpcError(error)) {
      return error.code;
    }

    throw error;
  }

  throw new Error("the call landed what the test expected it to refuse");
};

const searchTextOf = async (accountId: string, id: string) => {
  const [row] = await db
    .select({ text: fileSearch.text })
    .from(fileSearch)
    .where(and(eq(fileSearch.accountId, accountId), eq(fileSearch.fileId, id)));

  return row?.text;
};

dbSuite("a note's body saved over its version", () => {
  it("saves over the version it was opened at, stamping the file for every device to see", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const first = line("First.");
    const made = noteOf([first]);
    await workspace.files.create(made);
    const opened = await workspace.files.get({ id: made.id });
    assert.strictEqual(opened.bodyVersion, 1);
    const { head } = await workspace.changes({});

    const blocks = [first, line("Second.")];
    const saved = await workspace.files.saveBody({ baseVersion: 1, blocks, id: made.id });
    assert.deepStrictEqual(saved, { kind: "saved", seq: head + 1, version: 2 });
    assert.partialDeepStrictEqual(await workspace.files.get({ id: made.id }), {
      blocks,
      bodyVersion: 2,
      seq: head + 1,
    });
    assert.partialDeepStrictEqual(await workspace.files.row({ id: made.id }), {
      bodyVersion: 2,
      seq: head + 1,
    });
    assert.partialDeepStrictEqual(await workspace.changes({ after: head }), {
      head: head + 1,
      moved: { files: [{ id: made.id, seq: head + 1 }] },
    });
    assert.strictEqual(await searchTextOf(accountId, made.id), "First.\nSecond.");
  });

  it("answers a second save over the same version stale, keeping the first", async () => {
    const { workspace } = await personalWorkspace();
    const made = noteOf([line("Shared.")]);
    await workspace.files.create(made);
    const mine = [...made.blocks, line("From the phone.")];
    const theirs = [...made.blocks, line("From the Mac.")];

    assert.partialDeepStrictEqual(
      await workspace.files.saveBody({ baseVersion: 1, blocks: mine, id: made.id }),
      { kind: "saved", version: 2 },
    );
    assert.deepStrictEqual(
      await workspace.files.saveBody({ baseVersion: 1, blocks: theirs, id: made.id }),
      { kind: "stale", version: 2 },
    );
    assert.partialDeepStrictEqual(await workspace.files.get({ id: made.id }), {
      blocks: mine,
      bodyVersion: 2,
    });
  });

  it("answers a save sent again after its answer was lost as saved, writing nothing twice", async () => {
    const { workspace } = await personalWorkspace();
    const made = noteOf([line("Once.")]);
    await workspace.files.create(made);
    const blocks = [...made.blocks, line("Sent twice.")];
    const saved = await workspace.files.saveBody({ baseVersion: 1, blocks, id: made.id });
    assert.deepStrictEqual(
      await workspace.files.saveBody({ baseVersion: 1, blocks, id: made.id }),
      saved,
    );
    assert.partialDeepStrictEqual(await workspace.files.row({ id: made.id }), { bodyVersion: 2 });
  });

  it("answers a body past the cap full, and keeps the one it holds", async () => {
    const { workspace } = await personalWorkspace();
    const made = noteOf([line("Small.")]);
    await workspace.files.create(made);
    const blocks = Array.from({ length: 3 }, () => line("a".repeat(400_000)));
    assert.deepStrictEqual(
      await workspace.files.saveBody({ baseVersion: 1, blocks, id: made.id }),
      {
        kind: "full",
        maxBytes: BODY_MAX_BYTES,
      },
    );
    assert.partialDeepStrictEqual(await workspace.files.get({ id: made.id }), {
      blocks: made.blocks,
      bodyVersion: 1,
    });
  });

  it("answers a note in Deleted deleted, and one the workspace never held not found", async () => {
    const { workspace } = await personalWorkspace();
    const made = noteOf([line("Gone soon.")]);
    await workspace.files.create(made);
    await workspace.files.delete({ ids: [made.id] });
    assert.deepStrictEqual(
      await workspace.files.saveBody({ baseVersion: 1, blocks: [line("Too late.")], id: made.id }),
      { kind: "deleted" },
    );
    assert.partialDeepStrictEqual(await workspace.files.get({ id: made.id }), {
      blocks: made.blocks,
    });
    assert.strictEqual(
      await codeOf(
        workspace.files.saveBody({ baseVersion: 1, blocks: [], id: mintWorkspaceId(Date.now()) }),
      ),
      "NOT_FOUND",
    );
  });

  it("refuses a body naming a file the workspace does not hold, and saves it once it does", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const made = noteOf([line("A picture follows.")]);
    await workspace.files.create(made);

    const picture: BodyBlock = {
      block: { children: [{ text: "" }], id: "img1", sha: SHA, type: "img" },
      section: "note",
    };

    const blocks = [...made.blocks, picture];
    assert.strictEqual(
      await codeOf(workspace.files.saveBody({ baseVersion: 1, blocks, id: made.id })),
      "BLOB_MISSING",
    );
    await seedBlob(accountId, SHA);
    assert.partialDeepStrictEqual(
      await workspace.files.saveBody({ baseVersion: 1, blocks, id: made.id }),
      { kind: "saved", version: 2 },
    );
  });

  it("lands a page's article on the body as the person last saved it, so an older save is stale", async () => {
    const { workspace } = await personalWorkspace();
    const url = "https://pages.example/article";
    const { file } = await workspace.files.saveLink({ url });
    const thoughts = line("My thoughts first.");
    await workspace.files.saveBody({ baseVersion: 1, blocks: [thoughts], id: file.id });

    const article = paragraph(randomUUID(), "The article as read.");
    await workspace.files.save({
      article: [article],
      coverSha: null,
      facts: { author: null, description: null, lang: null, published: null, site: null },
      parentId: null,
      id: mintWorkspaceId(Date.now()),
      savedAt: SAVED_AT,
      title: "A page",
      url,
    });
    const read = [thoughts, { block: article, section: "article" }];
    assert.partialDeepStrictEqual(await workspace.files.get({ id: file.id }), {
      blocks: read,
      bodyVersion: 3,
    });

    const typed = [thoughts, line("Typed meanwhile.")];
    assert.deepStrictEqual(
      await workspace.files.saveBody({ baseVersion: 2, blocks: typed, id: file.id }),
      { kind: "stale", version: 3 },
    );
    const merged = [...typed, { block: article, section: "article" as const }];
    assert.partialDeepStrictEqual(
      await workspace.files.saveBody({ baseVersion: 3, blocks: merged, id: file.id }),
      { kind: "saved", version: 4 },
    );
  });

  it("saves through /v1/rpc as a tab does", async () => {
    const { cookie } = await signUpUser("body-save@example.test");
    const tab = v1Link(pageHeaders(cookie));
    const made = noteOf([line("Over the wire.")]);
    await tab.workspace.files.create(made);
    const blocks = [...made.blocks, line("Saved over it.")];
    assert.partialDeepStrictEqual(
      await tab.workspace.files.saveBody({ baseVersion: 1, blocks, id: made.id }),
      { kind: "saved", version: 2 },
    );
    assert.deepStrictEqual(
      await tab.workspace.files.saveBody({ baseVersion: 1, blocks: made.blocks, id: made.id }),
      { kind: "stale", version: 2 },
    );
  });
});
