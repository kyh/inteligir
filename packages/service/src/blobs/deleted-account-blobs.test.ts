import { randomUUID } from "node:crypto";

import { user } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";

import { makeAccount } from "../test-support/workspace.fixture.ts";
import { emptyDeletedAccounts } from "./deleted-account-blobs.ts";
import { accountBlobsPrefix } from "./blob-write.ts";
import { FILE_STORE } from "./blob-store-of.ts";

const BYTES = new TextEncoder().encode("bytes");
const MINUTE_MS = 60_000;

const keptBlobOf = async (accountId: string) => {
  const pathname = `${accountBlobsPrefix(accountId)}${"a".repeat(64)}/${randomUUID()}`;
  await FILE_STORE.put(pathname, BYTES, "image/png");
  await FILE_STORE.keep(pathname);

  return pathname;
};

dbSuite("emptying deleted accounts' files", () => {
  it("empties the folder of an account that went, one kept after it went too, and keeps a standing account's", async () => {
    const standing = await makeAccount();
    const deleted = await makeAccount();
    const standingFile = await keptBlobOf(standing);
    const deletedFiles = [await keptBlobOf(deleted), await keptBlobOf(deleted)];
    await db.delete(user).where(eq(user.id, deleted));
    deletedFiles.push(await keptBlobOf(deleted));

    assert.strictEqual(await emptyDeletedAccounts(Date.now() + MINUTE_MS), 1);

    for (const pathname of deletedFiles) {
      assert.strictEqual(await FILE_STORE.head(pathname), null);
    }

    assert.partialDeepStrictEqual(await FILE_STORE.head(standingFile), { expiresAt: null });
    assert.strictEqual(await emptyDeletedAccounts(Date.now() + MINUTE_MS), 0);
  });
});
