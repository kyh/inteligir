import path from "node:path";

import { env } from "../env.ts";
import { vercelBlobStore } from "./vercel-blob-store.ts";
import { diskBlobStore } from "./disk-blob-store.ts";
import type { DiskBlobStore } from "./disk-blob-store.ts";
import type { BlobStore } from "./blob-store.ts";

type BlobStoreMode =
  | { readonly kind: "blob"; readonly token: string }
  | { readonly kind: "disk"; readonly dir: string }
  | { readonly kind: "off" };

type BlobStoreSettings = Pick<typeof env, "BLOB_READ_WRITE_TOKEN" | "FILE_STORE_DIR">;

export const blobStoreModeOf = (
  { BLOB_READ_WRITE_TOKEN, FILE_STORE_DIR }: BlobStoreSettings,
  onVercel: boolean,
) => {
  if (BLOB_READ_WRITE_TOKEN !== undefined) {
    return { kind: "blob", token: BLOB_READ_WRITE_TOKEN } satisfies BlobStoreMode;
  }

  return (
    onVercel ? { kind: "off" } : { dir: path.resolve(FILE_STORE_DIR), kind: "disk" }
  ) satisfies BlobStoreMode;
};

const MODE = blobStoreModeOf(env, process.env.VERCEL === "1");

const NO_STORE =
  "This deployment keeps no files: connect a Blob store, which sets BLOB_READ_WRITE_TOKEN.";

const refused = async () => await Promise.reject(new Error(NO_STORE));

export const NO_FILE_STORE: BlobStore = {
  folders: async () => await Promise.resolve([]),
  head: refused,
  keep: refused,
  put: refused,
  read: refused,
  remove: refused,
  removePrefix: refused,
  uploadTicket: refused,
};

const DISK = MODE.kind === "disk" ? diskBlobStore(MODE.dir) : null;

export const FILE_STORE: BlobStore =
  MODE.kind === "blob" ? vercelBlobStore(MODE.token) : (DISK ?? NO_FILE_STORE);

export const DISK_FILE_STORE: DiskBlobStore | null = DISK;
