import { db } from "@repo/db/drizzle-client";
import { file } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";

import { env } from "../env.ts";
import { fileOf } from "../test-support/file-uploads.test-utils.ts";
import { makeAccount, seedFile } from "../test-support/workspace.fixture.ts";
import { FILE_STORE } from "./file-store-of.ts";
import { keepFile } from "./keep-file.ts";

dbSuite(keepFile.name, () => {
  it("keeps the bytes for good under their sha, once, and holds them a day each time it answers them", async () => {
    const accountId = await makeAccount();
    const writer = { accountId, actor: { kind: "fill" as const } };
    const { bytes, sha } = fileOf("a page's cover");
    assert.deepStrictEqual(await keepFile(writer, bytes, "image/webp; q=1"), {
      ok: true,
      value: sha,
    });
    const rows = await db.select().from(file).where(eq(file.accountId, accountId));
    assert.strictEqual(rows.length, 1);
    assert.partialDeepStrictEqual(rows, [
      { bytes: bytes.byteLength, mime: "image/webp", sha256: sha },
    ]);
    const [row] = rows;
    assert.partialDeepStrictEqual(await FILE_STORE.head(row?.pathname ?? ""), { expiresAt: null });

    await db.update(file).set({ touchedAt: 1 }).where(eq(file.accountId, accountId));
    const before = Date.now();
    assert.deepStrictEqual(await keepFile(writer, bytes, "image/webp"), {
      ok: true,
      value: sha,
    });
    const again = await db.select().from(file).where(eq(file.accountId, accountId));
    assert.deepStrictEqual(
      again.map(({ touchedAt: _, ...kept }) => kept),
      rows.map(({ touchedAt: _, ...kept }) => kept),
    );
    assert.ok((again[0]?.touchedAt ?? 0) >= before);
  });

  it("refuses bytes past the workspace's room, and lets them go", async () => {
    const accountId = await makeAccount();
    const bytesCap = env.WORKSPACE_STORAGE_CAP_BYTES;
    await seedFile(accountId, "f".repeat(64), { bytes: bytesCap });
    const { bytes } = fileOf("one byte too many");
    assert.partialDeepStrictEqual(
      await keepFile({ accountId, actor: { kind: "fill" } }, bytes, "image/png"),
      { ok: false, refusal: { kind: "quota" } },
    );
    const rows = await db.select().from(file).where(eq(file.accountId, accountId));
    assert.deepStrictEqual(
      rows.map((row) => row.sha256),
      ["f".repeat(64)],
    );
  });
});
