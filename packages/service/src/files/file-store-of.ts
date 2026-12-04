import path from "node:path";

import { env } from "../env.ts";
import { blobFileStore } from "./blob-file-store.ts";
import { diskFileStore } from "./disk-file-store.ts";
import type { DiskFileStore } from "./disk-file-store.ts";
import type { FileStore } from "./file-store.ts";

type FileStoreMode =
  | { readonly kind: "blob"; readonly token: string }
  | { readonly kind: "disk"; readonly dir: string }
  | { readonly kind: "off" };

type FileStoreSettings = Pick<typeof env, "BLOB_READ_WRITE_TOKEN" | "FILE_STORE_DIR">;

export const fileStoreModeOf = (
  { BLOB_READ_WRITE_TOKEN, FILE_STORE_DIR }: FileStoreSettings,
  onVercel: boolean,
) => {
  if (BLOB_READ_WRITE_TOKEN !== undefined) {
    return { kind: "blob", token: BLOB_READ_WRITE_TOKEN } satisfies FileStoreMode;
  }

  return (
    onVercel ? { kind: "off" } : { dir: path.resolve(FILE_STORE_DIR), kind: "disk" }
  ) satisfies FileStoreMode;
};

const MODE = fileStoreModeOf(env, process.env.VERCEL === "1");

const NO_STORE =
  "This deployment keeps no files: connect a Blob store, which sets BLOB_READ_WRITE_TOKEN.";

const refused = async () => await Promise.reject(new Error(NO_STORE));

export const NO_FILE_STORE: FileStore = {
  folders: async () => await Promise.resolve([]),
  head: refused,
  keep: refused,
  put: refused,
  read: refused,
  remove: refused,
  removePrefix: refused,
  uploadTicket: refused,
};

const DISK = MODE.kind === "disk" ? diskFileStore(MODE.dir) : null;

export const FILE_STORE: FileStore =
  MODE.kind === "blob" ? blobFileStore(MODE.token) : (DISK ?? NO_FILE_STORE);

export const DISK_FILE_STORE: DiskFileStore | null = DISK;
