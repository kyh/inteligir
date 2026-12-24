import { createHash, randomUUID } from "node:crypto";

import { UNKNOWN_FILE_TYPE } from "@repo/contract/files/file-kind";
import { BLOB_MAX_BYTES } from "@repo/contract/workspace/workspace-blobs";
import { db } from "@repo/db/drizzle-client";
import { blob } from "@repo/db/workspace-schema";
import { z } from "zod";

import { holdRoomFor, roomRefusalFor } from "../workspace/workspace-quota.ts";
import type { WorkspaceResult } from "../workspace/workspace-refusal.ts";
import { writeWorkspace } from "../workspace/workspace-store.ts";
import type { WorkspaceWriter } from "../workspace/workspace-store.ts";
import { touchBlob } from "../workspace/file-names.ts";
import { dropJob } from "../workspace/job-queue.ts";
import { releaseAsk, releaseJobId, UNNAMED_HOLD_MS } from "./blob-release.ts";
import { FILE_STORE } from "./blob-store-of.ts";
import type { UploadTicket } from "./blob-store.ts";
import { openUpload, sealUpload } from "./upload-seal.ts";

const UPLOAD_WINDOW_MS = 60 * 60 * 1000;

export const FILES_ROOT = "files/";

export const accountBlobsPrefix = (accountId: string) => `${FILES_ROOT}${accountId}/`;

const blobPathname = (accountId: string, sha: string, nonce: string) =>
  `${accountBlobsPrefix(accountId)}${sha}/${nonce}`;

const MEDIA_TYPE = /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/u;

export const mediaTypeOf = (header: string) => {
  const type = header.split(";")[0]?.trim().toLowerCase() ?? "";

  return MEDIA_TYPE.test(type) ? type : UNKNOWN_FILE_TYPE;
};

export type Reserved =
  | { readonly kind: "held" }
  | ({ readonly kind: "upload"; readonly uploadId: string } & UploadTicket);

export const reserveBlob = async (
  { accountId }: WorkspaceWriter,
  ask: { readonly sha: string; readonly bytes: number; readonly mime: string },
): Promise<WorkspaceResult<Reserved>> => {
  const { bytes, sha } = ask;

  if (bytes > BLOB_MAX_BYTES) {
    return { ok: false, refusal: { kind: "blob-too-large" } };
  }

  if ((await touchBlob(db, accountId, sha, Date.now())) !== null) {
    return { ok: true, value: { kind: "held" } };
  }

  const full = await roomRefusalFor(db, accountId, bytes);

  if (full !== null) {
    return { ok: false, refusal: full };
  }

  const mime = mediaTypeOf(ask.mime);
  const nonce = randomUUID();

  const ticket = await FILE_STORE.uploadTicket({
    bytes,
    mime,
    pathname: blobPathname(accountId, sha, nonce),
    validUntil: Date.now() + UPLOAD_WINDOW_MS,
  });

  return {
    ok: true,
    value: { ...ticket, kind: "upload", uploadId: sealUpload({ bytes, mime, nonce, sha }) },
  };
};

const settledSchema = z.object({ kind: z.enum(["held", "kept"]) });

type Settled = z.infer<typeof settledSchema>;

interface KeptObject {
  readonly sha: string;
  readonly pathname: string;
  readonly bytes: number;
  readonly mime: string;
}

/** Asks for the object's removal a day on, which the row that names it calls off. Committed before the object is kept:
 *  one kept by a call that then died has no expiry and no row, so nothing else would let it go. */
const askReleaseUnlessNamed = async (writer: WorkspaceWriter, pathname: string) =>
  await writeWorkspace(writer, { answer: z.null(), opId: undefined }, async (scope) => {
    await scope.askJobs([{ ...releaseAsk(pathname), afterMs: UNNAMED_HOLD_MS }]);

    return null;
  });

const nameObject = async (
  writer: WorkspaceWriter,
  { bytes, mime, pathname, sha }: KeptObject,
): Promise<WorkspaceResult<Settled>> => {
  const asked = await askReleaseUnlessNamed(writer, pathname);

  if (!asked.ok) {
    return asked;
  }

  return await writeWorkspace(writer, { answer: settledSchema, opId: undefined }, async (scope) => {
    const held = await touchBlob(scope.tx, scope.accountId, sha, scope.now);

    if (held !== null && held.pathname !== pathname) {
      return { kind: "held" } satisfies Settled;
    }

    await dropJob(scope.tx, { accountId: scope.accountId, id: releaseJobId(pathname) });

    if (held !== null) {
      return { kind: "kept" } satisfies Settled;
    }

    await holdRoomFor(scope, bytes);
    await FILE_STORE.keep(pathname);
    await scope.tx.insert(blob).values({
      accountId: scope.accountId,
      bytes,
      createdAt: scope.now,
      mime,
      pathname,
      sha256: sha,
      touchedAt: scope.now,
    });

    return { kind: "kept" } satisfies Settled;
  });
};

export const recordKeptBlob = async (writer: WorkspaceWriter, kept: KeptObject) => {
  const written = await nameObject(writer, kept);
  const copy = written.ok ? written.value.kind === "held" : written.refusal.kind !== "busy";

  if (copy) {
    await FILE_STORE.remove(kept.pathname);
  }

  return written;
};

const sha256Of = async (body: ReadableStream<Uint8Array>) => {
  const hash = createHash("sha256");

  for await (const chunk of body) {
    hash.update(chunk);
  }

  return hash.digest("hex");
};

export const settleBlob = async (
  writer: WorkspaceWriter,
  { sha, uploadId }: { readonly sha: string; readonly uploadId: string },
) => {
  const seal = openUpload(uploadId);

  if (seal === null || seal.sha !== sha) {
    return { ok: false, refusal: { kind: "not-found" } } satisfies WorkspaceResult<Settled>;
  }

  const pathname = blobPathname(writer.accountId, sha, seal.nonce);
  const held = await touchBlob(db, writer.accountId, sha, Date.now());

  if (held !== null) {
    if (held.pathname !== pathname) {
      await FILE_STORE.remove(pathname);
    }

    return {
      ok: true,
      value: { kind: held.pathname === pathname ? "kept" : "held" },
    } satisfies WorkspaceResult<Settled>;
  }

  const object = await FILE_STORE.head(pathname);

  if (object === null) {
    return { ok: false, refusal: { kind: "not-found" } } satisfies WorkspaceResult<Settled>;
  }

  if (object.bytes !== seal.bytes) {
    await FILE_STORE.remove(pathname);

    return {
      ok: false,
      refusal: { kind: object.bytes > seal.bytes ? "blob-too-large" : "blob-mismatch" },
    } satisfies WorkspaceResult<Settled>;
  }

  const read = await FILE_STORE.read(pathname, null);

  if (read === null) {
    return { ok: false, refusal: { kind: "not-found" } } satisfies WorkspaceResult<Settled>;
  }

  if ((await sha256Of(read.body)) !== sha) {
    await FILE_STORE.remove(pathname);

    return { ok: false, refusal: { kind: "blob-mismatch" } } satisfies WorkspaceResult<Settled>;
  }

  return await recordKeptBlob(writer, { bytes: object.bytes, mime: seal.mime, pathname, sha });
};
