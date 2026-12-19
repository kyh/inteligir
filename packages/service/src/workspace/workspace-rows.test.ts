import { randomUUID } from "node:crypto";

import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { noteFixture, paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { db } from "@repo/db/drizzle-client";
import { file, fileBody, fileLink } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { makeAccount, seedFile } from "../test-support/workspace.fixture.ts";
import { linkRowsOf, readFile } from "./workspace-rows.ts";

dbSuite("an file's rows", () => {
  it("read back as the file they were written from, times and JSON whole", async () => {
    const accountId = await makeAccount();

    const fields = noteFixture({
      aliases: ["Other name"],
      deletedAt: 1_700_000_000_123,
      pinnedAt: 1_700_000_000_456,
      properties: { rating: 5, status: "draft" },
      title: "Ünïcode Title",
    });

    const stored = await seedFile(accountId, {
      blocks: [{ block: paragraph("p1", "the first line"), section: "note" }],
      fields,
      seq: 7,
    });

    assert.deepStrictEqual(await readFile(db, accountId, stored.id), stored);

    const [row] = await db
      .select({ pinned: file.pinned, titleSort: file.titleSort })
      .from(file)
      .where(eq(file.id, stored.id));

    assert.deepStrictEqual(row, { pinned: true, titleSort: "ünïcode title" });
  });

  it("are read only under the account that holds them", async () => {
    const accountId = await makeAccount();
    const stored = await seedFile(accountId, { fields: noteFixture() });
    assert.strictEqual(await readFile(db, await makeAccount(), stored.id), null);
    assert.strictEqual(await readFile(db, accountId, randomUUID()), null);
  });

  it("keep the body's bytes and each link once", async () => {
    const accountId = await makeAccount();
    const target = randomUUID();

    const blocks: readonly BodyBlock[] = [
      {
        block: {
          children: [
            { text: "see #Inline and " },
            { children: [{ text: "" }], key: target, type: "mention", value: "Them" },
            { children: [{ text: "" }], key: target, type: "mention", value: "Them" },
          ],
          id: "p1",
          type: "p",
        },
        section: "note",
      },
    ];

    const stored = await seedFile(accountId, { blocks, fields: noteFixture({}) });

    const [body] = await db
      .select({ bytes: fileBody.bytes })
      .from(fileBody)
      .where(eq(fileBody.fileId, stored.id));

    assert.strictEqual(body?.bytes, Buffer.byteLength(JSON.stringify(blocks)));
    assert.deepStrictEqual(
      await db
        .select({ targetId: fileLink.targetId })
        .from(fileLink)
        .where(eq(fileLink.sourceId, stored.id)),
      [{ targetId: target }],
    );
  });
});

describe(linkRowsOf.name, () => {
  it("keeps a link to an file and one to an address apart", () => {
    assert.deepStrictEqual(
      linkRowsOf("account", "source", [
        { targetId: "file", targetKey: null },
        { targetId: null, targetKey: "example.com/page" },
        { targetId: null, targetKey: "example.com/page" },
      ]),
      [
        { accountId: "account", sourceId: "source", targetId: "file", targetKey: null },
        { accountId: "account", sourceId: "source", targetId: null, targetKey: "example.com/page" },
      ],
    );
  });
});
