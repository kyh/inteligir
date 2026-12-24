import { BLOB_MAX_BYTES } from "@repo/contract/workspace/workspace-blobs";
import { user } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { blob, job, workspaceState } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";

import { env } from "../env.ts";
import { drainJobs } from "../jobs/drain-jobs.ts";
import { mintWorkspaceId } from "../workspace/workspace-ids.ts";
import { buildHeaders, phoneHeaders, v1Link } from "../test-support/v1-link.test-utils.ts";
import { signInPhone, signUpUser, userIdOf } from "../test-support/auth-requests.test-utils.ts";
import { fileOf, putTo, sendFile } from "../test-support/file-uploads.test-utils.ts";
import { personalWorkspace, seedBlob } from "../test-support/workspace.fixture.ts";
import { releaseUnnamedBlobs } from "./blob-release.ts";
import { FILE_STORE } from "./blob-store-of.ts";

const statusOf = async (sent: Promise<Response>) => {
  const { status } = await sent;

  return status;
};

const TEN = "0123456789";

type Workspace = Awaited<ReturnType<typeof personalWorkspace>>["workspace"];

const reserved = async (workspace: Workspace, sha: string, mime = "image/png") => {
  const answer = await workspace.blobs.reserve({ bytes: 10, mime, sha });

  if (answer.kind !== "upload") {
    throw new Error("the workspace held a blob the test reserved");
  }

  const pathname = new URL(answer.url, "http://cloud.test").searchParams.get("pathname") ?? "";

  return { ...answer, pathname };
};

const rowOf = async (accountId: string, sha: string) => {
  const [row] = await db.select().from(blob).where(eq(blob.accountId, accountId));

  return row?.sha256 === sha ? row : null;
};

const housekeep = async (accountId: string) => {
  await db.insert(workspaceState).values({ accountId }).onConflictDoNothing();
  await db.transaction(async (tx) => await releaseUnnamedBlobs(tx, Date.now()));
};

/** Settles an upload in a call that dies once its object is kept, before its row lands. */
const settleCutShort = async (
  workspace: Workspace,
  settle: { readonly sha: string; readonly uploadId: string },
) => {
  const keep = FILE_STORE.keep.bind(FILE_STORE);

  const cut = mock.method(FILE_STORE, "keep", async (pathname: string) => {
    await keep(pathname);

    throw new Error("the connection is gone");
  });

  try {
    await assert.rejects(workspace.blobs.settle(settle));
  } finally {
    cut.mock.restore();
  }
};

const drainADayOn = async (accountId: string) => {
  mock.timers.enable({ apis: ["Date"], now: Date.now() + 25 * 60 * 60_000 });

  try {
    await drainJobs({ accountId, budgetMs: 10_000 });
  } finally {
    mock.timers.reset();
  }
};

const signedIn = async (email: string) => {
  const { cookie } = await signUpUser(email);
  const phone = phoneHeaders(await signInPhone(email));

  return { accountId: await userIdOf(cookie), phone };
};

dbSuite("reserve", () => {
  it("names an upload on the cloud's own origin, at the type it was sent as", async () => {
    const { workspace } = await personalWorkspace();
    const { sha } = fileOf(TEN);
    const upload = await reserved(workspace, sha, "Image/PNG; charset=binary");
    assert.match(upload.url, /^\/api\/dev\/files\?/u);
    assert.deepStrictEqual(upload.headers, { "content-type": "image/png" });
    assert.match(upload.pathname, new RegExp(`^files/[^/]+/${sha}/[^/]+$`, "u"));
    const unknown = await reserved(workspace, sha, "not a type");
    assert.deepStrictEqual(unknown.headers, { "content-type": "application/octet-stream" });
    assert.notStrictEqual(unknown.uploadId, upload.uploadId);
  });

  it("answers held for a blob the workspace holds, which is never sent again", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { sha } = fileOf(TEN);
    await seedBlob(accountId, sha);
    assert.deepStrictEqual(await workspace.blobs.reserve({ bytes: 10, mime: "image/png", sha }), {
      kind: "held",
    });
  });

  it("refuses a blob past 100 MiB, and one past the workspace's room", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { sha } = fileOf(TEN);
    await assert.rejects(
      workspace.blobs.reserve({ bytes: BLOB_MAX_BYTES + 1, mime: "video/mp4", sha }),
      {
        code: "PAYLOAD_TOO_LARGE",
        message: "This file is larger than your workspace keeps.",
      },
    );
    const bytesCap = env.WORKSPACE_STORAGE_CAP_BYTES;
    await seedBlob(accountId, "f".repeat(64), { bytes: bytesCap });
    await assert.rejects(workspace.blobs.reserve({ bytes: 10, mime: "image/png", sha }), {
      code: "QUOTA",
      data: { bytesCap, bytesUsed: bytesCap },
    });
  });
});

dbSuite("settle", () => {
  it("keeps what was sent for good, and finds it kept when sent again", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { bytes, sha } = fileOf(TEN);
    const upload = await reserved(workspace, sha);
    assert.strictEqual(await statusOf(putTo(upload.url, bytes, "image/png")), 200);
    const head = await FILE_STORE.head(upload.pathname);
    assert.ok(Number.isFinite(head?.expiresAt));

    const settle = { sha, uploadId: upload.uploadId };
    assert.deepStrictEqual(await workspace.blobs.settle(settle), { kind: "kept" });
    assert.deepStrictEqual(await FILE_STORE.head(upload.pathname), {
      bytes: 10,
      expiresAt: null,
      mime: "image/png",
    });
    assert.partialDeepStrictEqual(await rowOf(accountId, sha), {
      bytes: 10,
      mime: "image/png",
      pathname: upload.pathname,
    });
    assert.deepStrictEqual(await workspace.blobs.settle(settle), { kind: "kept" });
  });

  it("answers held for a copy the workspace came to hold, and lets the copy go", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { bytes, sha } = fileOf(TEN);
    const first = await reserved(workspace, sha);
    const second = await reserved(workspace, sha);
    await putTo(first.url, bytes, "image/png");
    await putTo(second.url, bytes, "image/png");
    assert.deepStrictEqual(await workspace.blobs.settle({ sha, uploadId: first.uploadId }), {
      kind: "kept",
    });
    assert.deepStrictEqual(await workspace.blobs.settle({ sha, uploadId: second.uploadId }), {
      kind: "held",
    });
    assert.strictEqual(await FILE_STORE.head(second.pathname), null);
    assert.partialDeepStrictEqual(await rowOf(accountId, sha), { pathname: first.pathname });
  });

  it("refuses bytes that hash to another sha, or more than were reserved, and lets them go", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { sha } = fileOf(TEN);
    const swapped = await reserved(workspace, sha);
    await putTo(swapped.url, fileOf("9876543210").bytes, "image/png");
    await assert.rejects(workspace.blobs.settle({ sha, uploadId: swapped.uploadId }), {
      code: "BAD_REQUEST",
      message: "This file changed on this device before it was sent.",
    });
    assert.strictEqual(await FILE_STORE.head(swapped.pathname), null);

    const short = await reserved(workspace, sha);
    await putTo(short.url, fileOf("01234").bytes, "image/png");
    await assert.rejects(workspace.blobs.settle({ sha, uploadId: short.uploadId }), {
      code: "BAD_REQUEST",
    });

    const long = await reserved(workspace, sha);
    await FILE_STORE.put(long.pathname, fileOf("0123456789ab").bytes, "image/png");
    await assert.rejects(workspace.blobs.settle({ sha, uploadId: long.uploadId }), {
      code: "PAYLOAD_TOO_LARGE",
      message: "This file is larger than your workspace keeps.",
    });
    assert.strictEqual(await FILE_STORE.head(long.pathname), null);
    assert.strictEqual(await rowOf(accountId, sha), null);
  });

  it("finds no upload it never signed, none not sent yet, and none of another account's", async () => {
    const { workspace } = await personalWorkspace();
    const other = await personalWorkspace();
    const { bytes, sha } = fileOf(TEN);
    const upload = await reserved(workspace, sha);
    const notFound = { code: "NOT_FOUND" };
    await assert.rejects(workspace.blobs.settle({ sha, uploadId: upload.uploadId }), notFound);
    await putTo(upload.url, bytes, "image/png");
    const [body = ""] = upload.uploadId.split(".");

    for (const uploadId of [`${body}.forged`, "nonsense"]) {
      await assert.rejects(workspace.blobs.settle({ sha, uploadId }), notFound);
    }

    await assert.rejects(
      workspace.blobs.settle({ sha: fileOf("other").sha, uploadId: upload.uploadId }),
      notFound,
    );
    await assert.rejects(
      other.workspace.blobs.settle({ sha, uploadId: upload.uploadId }),
      notFound,
    );
    assert.deepStrictEqual(await workspace.blobs.settle({ sha, uploadId: upload.uploadId }), {
      kind: "kept",
    });
  });

  it("refuses a blob past the room the workspace has left by the time it settles", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { bytes, sha } = fileOf(TEN);
    const upload = await reserved(workspace, sha);
    await putTo(upload.url, bytes, "image/png");
    const bytesCap = env.WORKSPACE_STORAGE_CAP_BYTES;
    await seedBlob(accountId, "f".repeat(64), { bytes: bytesCap });
    await assert.rejects(workspace.blobs.settle({ sha, uploadId: upload.uploadId }), {
      code: "QUOTA",
      data: { bytesCap, bytesUsed: bytesCap },
    });
    assert.strictEqual(await FILE_STORE.head(upload.pathname), null);
  });

  it("lets go, a day on, what a settle that died had kept", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { bytes, sha } = fileOf(TEN);
    const upload = await reserved(workspace, sha);
    await putTo(upload.url, bytes, "image/png");
    await settleCutShort(workspace, { sha, uploadId: upload.uploadId });
    assert.strictEqual(await rowOf(accountId, sha), null);
    assert.partialDeepStrictEqual(await FILE_STORE.head(upload.pathname), { expiresAt: null });

    await drainADayOn(accountId);
    assert.strictEqual(await FILE_STORE.head(upload.pathname), null);
  });

  it("keeps for good what a settle asked again after one that died", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { bytes, sha } = fileOf(TEN);
    const upload = await reserved(workspace, sha);
    const settle = { sha, uploadId: upload.uploadId };
    await putTo(upload.url, bytes, "image/png");
    await settleCutShort(workspace, settle);
    assert.deepStrictEqual(await workspace.blobs.settle(settle), { kind: "kept" });
    assert.deepStrictEqual(await db.select().from(job).where(eq(job.accountId, accountId)), []);

    await drainADayOn(accountId);
    assert.partialDeepStrictEqual(await FILE_STORE.head(upload.pathname), { expiresAt: null });
  });

  it("refuses an account deleted while its upload was on its way", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { bytes, sha } = fileOf(TEN);
    const upload = await reserved(workspace, sha);
    await putTo(upload.url, bytes, "image/png");
    await db.delete(user).where(eq(user.id, accountId));
    await assert.rejects(workspace.blobs.settle({ sha, uploadId: upload.uploadId }), {
      code: "GONE",
      message: "This account was deleted.",
    });
    assert.strictEqual(await FILE_STORE.head(upload.pathname), null);
  });
});

dbSuite("a held answer", () => {
  it("holds the blob a day for the write naming it, past housekeeping's next release", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { sha } = fileOf(TEN);
    await seedBlob(accountId, sha, { touchedAt: 1 });
    assert.deepStrictEqual(await workspace.blobs.reserve({ bytes: 10, mime: "image/png", sha }), {
      kind: "held",
    });
    await housekeep(accountId);
    const savedAt = Date.now();
    assert.partialDeepStrictEqual(
      await workspace.files.upload({
        parentId: null,
        id: mintWorkspaceId(savedAt),
        name: "photo.png",
        savedAt,
        sha,
      }),
      { file: { fields: { originalSha: sha } } },
    );
  });

  it("holds the blob a settle of a copy answers held for", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { bytes, sha } = fileOf(TEN);
    const first = await reserved(workspace, sha);
    const second = await reserved(workspace, sha);
    await putTo(first.url, bytes, "image/png");
    await putTo(second.url, bytes, "image/png");
    await workspace.blobs.settle({ sha, uploadId: first.uploadId });
    await db.update(blob).set({ touchedAt: 1 }).where(eq(blob.accountId, accountId));
    assert.deepStrictEqual(await workspace.blobs.settle({ sha, uploadId: second.uploadId }), {
      kind: "held",
    });
    await housekeep(accountId);
    assert.partialDeepStrictEqual(await rowOf(accountId, sha), { pathname: first.pathname });
  });

  it("is an upload again once housekeeping let the blob go", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const { sha } = fileOf(TEN);
    await seedBlob(accountId, sha, { touchedAt: 1 });
    await housekeep(accountId);
    assert.strictEqual(await rowOf(accountId, sha), null);
    assert.partialDeepStrictEqual(
      await workspace.blobs.reserve({ bytes: 10, mime: "image/png", sha }),
      { kind: "upload" },
    );
  });
});

dbSuite("an upload end to end", () => {
  it("lands through a device's own client, and is held the next time", async () => {
    const { accountId, phone } = await signedIn("files-device@example.test");
    const ten = fileOf(TEN);
    await sendFile(phone, ten);
    assert.partialDeepStrictEqual(await rowOf(accountId, ten.sha), { bytes: 10 });
    await sendFile(phone, ten);
    const link = v1Link(phone);
    assert.deepStrictEqual(
      await link.workspace.blobs.reserve({ bytes: 10, mime: "image/png", sha: ten.sha }),
      { kind: "held" },
    );
  });

  it("refuses it in the wire's own errors, which a client reads as a call's", async () => {
    const { accountId, phone } = await signedIn("files-refusals@example.test");
    const ten = fileOf(TEN);
    await assert.rejects(sendFile(phone, { bytes: fileOf("9876543210").bytes, sha: ten.sha }), {
      code: "BAD_REQUEST",
      defined: true,
    });
    await assert.rejects(sendFile(buildHeaders(), ten), {
      code: "UNAUTHORIZED",
      defined: true,
    });
    const bytesCap = env.WORKSPACE_STORAGE_CAP_BYTES;
    await seedBlob(accountId, "f".repeat(64), { bytes: bytesCap });
    await assert.rejects(sendFile(phone, ten), {
      code: "QUOTA",
      data: { bytesCap, bytesUsed: bytesCap },
      defined: true,
      message: "Your workspace is full.",
    });
  });
});

describe("the folder store's upload route", () => {
  dbSuite("an upload's address", () => {
    it("takes the one object it signs, once, at its type and size, before its time", async () => {
      const { workspace } = await personalWorkspace();
      const { bytes, sha } = fileOf(TEN);
      const upload = await reserved(workspace, sha);
      assert.strictEqual(await statusOf(putTo(upload.url, bytes, "image/jpeg")), 403);
      assert.strictEqual(
        await statusOf(putTo(upload.url, fileOf("0123456789ab").bytes, "image/png")),
        413,
      );
      const tampered = upload.url.replace("bytes=10", "bytes=12");
      assert.strictEqual(await statusOf(putTo(tampered, bytes, "image/png")), 403);
      assert.strictEqual(await statusOf(putTo(upload.url, bytes, "image/png")), 200);
      assert.strictEqual(await statusOf(putTo(upload.url, bytes, "image/png")), 409);

      const late = await reserved(workspace, fileOf("late").sha);
      mock.timers.enable({ apis: ["Date"], now: Date.now() + 2 * 60 * 60 * 1000 });

      try {
        assert.strictEqual(await statusOf(putTo(late.url, bytes, "image/png")), 403);
      } finally {
        mock.timers.reset();
      }
    });
  });
});
