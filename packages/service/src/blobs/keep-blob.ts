import { createHash, randomUUID } from "node:crypto";

import { BLOB_MAX_BYTES } from "@repo/contract/workspace/workspace-blobs";
import { db } from "@repo/db/drizzle-client";

import type { WorkspaceResult } from "../workspace/workspace-refusal.ts";
import type { WorkspaceWriter } from "../workspace/workspace-store.ts";
import { accountBlobsPrefix, recordKeptBlob, mediaTypeOf } from "./blob-write.ts";
import { touchBlob } from "../workspace/file-names.ts";
import { FILE_STORE } from "./blob-store-of.ts";

export const keepBlob = async (writer: WorkspaceWriter, bytes: Uint8Array, mime: string) => {
  if (bytes.byteLength > BLOB_MAX_BYTES) {
    return { ok: false, refusal: { kind: "blob-too-large" } } satisfies WorkspaceResult<string>;
  }

  const sha = createHash("sha256").update(bytes).digest("hex");

  if ((await touchBlob(db, writer.accountId, sha, Date.now())) !== null) {
    return { ok: true, value: sha } satisfies WorkspaceResult<string>;
  }

  const pathname = `${accountBlobsPrefix(writer.accountId)}${sha}/${randomUUID()}`;
  const type = mediaTypeOf(mime);
  await FILE_STORE.put(pathname, bytes, type);

  const written = await recordKeptBlob(writer, {
    bytes: bytes.byteLength,
    mime: type,
    pathname,
    sha,
  });

  return (written.ok ? { ok: true, value: sha } : written) satisfies WorkspaceResult<string>;
};
