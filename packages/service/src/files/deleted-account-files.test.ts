import { randomUUID } from "node:crypto";

import { user } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";

import { makeAccount } from "../test-support/workspace.fixture.ts";
import { emptyDeletedAccounts } from "./deleted-account-files.ts";
import { accountFilesPrefix } from "./file-landing.ts";
import { FILE_STORE } from "./file-store-of.ts";

const BYTES = new TextEncoder().encode("bytes");
const MINUTE_MS = 60_000;

const keptFileOf = async (accountId: string) => {
  const pathname = `${accountFilesPrefix(accountId)}${"a".repeat(64)}/${randomUUID()}`;
  await FILE_STORE.put(pathname, BYTES, "image/png");
  await FILE_STORE.keep(pathname);

  return pathname;
};

dbSuite("emptying deleted accounts' files", () => {
  it("empties the folder of an account that went, one kept after it went too, and keeps a standing account's", async () => {
    const standing = await makeAccount();
    const deleted = await makeAccount();
    const standingFile = await keptFileOf(standing);
    const deletedFiles = [await keptFileOf(deleted), await keptFileOf(deleted)];
    await db.delete(user).where(eq(user.id, deleted));
    deletedFiles.push(await keptFileOf(deleted));

    assert.strictEqual(await emptyDeletedAccounts(Date.now() + MINUTE_MS), 1);

    for (const pathname of deletedFiles) {
      assert.strictEqual(await FILE_STORE.head(pathname), null);
    }

    assert.partialDeepStrictEqual(await FILE_STORE.head(standingFile), { expiresAt: null });
    assert.strictEqual(await emptyDeletedAccounts(Date.now() + MINUTE_MS), 0);
  });
});
