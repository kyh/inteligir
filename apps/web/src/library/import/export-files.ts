import { BlobReader, ZipReader } from "@zip.js/zip.js/lib/zip-core-native.js";

export interface ExportFile {
  readonly path: string;
  readonly text: string;
}

const TEXT_MAX_BYTES = 200 * 1024 * 1024;

const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04] as const;

const decoder = new TextDecoder();

const isZip = async (file: Blob) => {
  const head = new Uint8Array(await file.slice(0, ZIP_MAGIC.length).arrayBuffer());

  return ZIP_MAGIC.every((byte, at) => head[at] === byte);
};

const nameOf = (file: Blob) => (file instanceof File ? file.name : "");

const withoutBom = (text: string) => (text.startsWith("﻿") ? text.slice(1) : text);

export const exportFiles = async (file: Blob, wanted: (path: string) => boolean) => {
  if (!(await isZip(file))) {
    return [{ path: nameOf(file), text: withoutBom(await file.text()) }] satisfies ExportFile[];
  }

  try {
    const entries = await new ZipReader(new BlobReader(file)).getEntries();
    const files: ExportFile[] = [];

    for (const entry of entries) {
      if (!entry.directory && entry.uncompressedSize <= TEXT_MAX_BYTES && wanted(entry.filename)) {
        const bytes = new Uint8Array(await entry.arrayBuffer());
        files.push({ path: entry.filename, text: withoutBom(decoder.decode(bytes)) });
      }
    }

    return files satisfies ExportFile[] | null;
  } catch {
    return null;
  }
};

export const baseName = (path: string) => path.split("/").at(-1) ?? path;
