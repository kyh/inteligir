import { dirnamePath } from "@repo/contract/knowledge/folder-path";
import { BLOB_MAX_BYTES } from "@repo/contract/library/library-blobs";
import { fileSha } from "@repo/contract/library/file-sha";
import {
  fileTypeOf,
  importPathKind,
  importPlannedDoc,
  openPlan,
  planFileItems,
  planImport,
  unwrapExport,
} from "@repo/editor/headless/codec/import-plan";
import type { ImportEntry, PlanIds, PlannedDoc } from "@repo/editor/headless/codec/import-plan";
import { frontmatterEnd } from "@repo/editor/headless/markdown/frontmatter";
import { lfOnly } from "@repo/editor/headless/markdown/md-read";
import { BlobReader, ZipReader } from "@zip.js/zip.js/lib/zip-core-native.js";
import type { FileEntry } from "@zip.js/zip.js/lib/zip-core-native.js";

import {
  createBatcher,
  importFolder,
  importItemId,
  ImportStoppedError,
  inChunks,
  inPool,
} from "./import-landing.ts";
import type { ImportCell, ImportReader } from "./import-landing.ts";

export const NOT_A_ZIP =
  "This file isn't a zip of notes. Choose a .zip of a folder of Markdown files, such as your Obsidian folder.";

const NOTE_MAX_BYTES = 1024 * 1024;

export const PATHS_AT_ONCE = 3;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

interface Listed {
  readonly path: string;
  readonly entry: FileEntry;
}

const listZip = async (file: Blob) => {
  try {
    const entries = await new ZipReader(new BlobReader(file)).getEntries();

    return entries.flatMap((entry) => (entry.directory ? [] : [{ entry, path: entry.filename }]));
  } catch {
    return null;
  }
};

const bytesOf = async (entry: FileEntry) => {
  try {
    return new Uint8Array(await entry.arrayBuffer()) satisfies Uint8Array<ArrayBuffer> | null;
  } catch {
    return null;
  }
};

const fileBytesOf = async (entry: FileEntry) =>
  entry.uncompressedSize > BLOB_MAX_BYTES ? null : await bytesOf(entry);

const textOf = async (entry: FileEntry) => {
  const bytes = await bytesOf(entry);

  return bytes === null ? null : decoder.decode(bytes);
};

const frontmatterOf = (text: string) => {
  const lines = lfOnly(text);

  return lines.slice(0, frontmatterEnd(lines) ?? 0);
};

const heldFiles = async (cell: ImportCell, listing: readonly Listed[]) => {
  const files = listing.filter(({ path }) => importPathKind(path) === "file");

  const hashed = await inPool(files, PATHS_AT_ONCE, async ({ entry, path }) => {
    const bytes = await fileBytesOf(entry);

    return bytes === null ? [] : [{ path, sha: fileSha(bytes) }];
  });

  const shas = hashed.flat();

  const named = new Set(
    await inChunks([...new Set(shas.map(({ sha }) => sha))], async (chunk) => {
      const answer = await cell.named(chunk);

      return answer.named;
    }),
  );

  return new Map(
    shas.flatMap(({ path, sha }) => (named.has(sha) ? [[path, sha]] : [])),
  ) satisfies ReadonlyMap<string, string>;
};

const readListed: (
  cell: ImportCell,
  held: ReadonlyMap<string, string>,
  listed: Listed,
) => Promise<ImportEntry | "skipped" | "unreadable"> = async (
  cell: ImportCell,
  held: ReadonlyMap<string, string>,
  { entry, path }: Listed,
) => {
  const kind = importPathKind(path);

  switch (kind) {
    case "skipped": {
      return kind;
    }

    case "doc": {
      const text = entry.uncompressedSize > NOTE_MAX_BYTES ? null : await textOf(entry);

      return (text === null ? "unreadable" : { kind, path, text: frontmatterOf(text) }) satisfies
        | ImportEntry
        | "skipped"
        | "unreadable";
    }

    case "file": {
      const heldSha = held.get(path);

      if (heldSha !== undefined) {
        return { kind, path, sha: heldSha } satisfies ImportEntry | "skipped" | "unreadable";
      }

      const bytes = await fileBytesOf(entry);
      const sha = bytes === null ? null : await cell.keep(bytes, fileTypeOf(path));

      return (sha === null ? "unreadable" : { kind, path, sha }) satisfies
        | ImportEntry
        | "skipped"
        | "unreadable";
    }

    default: {
      throw new Error(`unexpected ${String(kind satisfies never)}`);
    }
  }
};

const settleDocs = async (cell: ImportCell, docs: readonly PlannedDoc[]) =>
  await inChunks(docs, async (chunk) => {
    const notes = await cell.settle(chunk.map((doc) => ({ id: doc.itemId, url: doc.url })));

    return chunk.map((doc, index) => {
      const note = notes[index];

      if (note === undefined) {
        throw new Error("the library answered fewer notes than it was asked about");
      }

      return { doc: { ...doc, itemId: note.id }, standing: note.standing };
    });
  });

export const readMarkdownZip: ImportReader = async (file, cell, progress) => {
  const listing = await listZip(file);

  if (listing === null) {
    throw new ImportStoppedError(NOT_A_ZIP);
  }

  const fingerprint = fileSha(
    encoder.encode(
      JSON.stringify(listing.map(({ entry, path }) => [path, entry.crc32, entry.uncompressedSize])),
    ),
  );

  const ids: PlanIds = { newItemId: (path) => importItemId(fingerprint, path) };
  const entries: ImportEntry[] = [];
  const notes = new Map<string, FileEntry>();
  const unwrapped = unwrapExport(listing);
  const held = await heldFiles(cell, unwrapped);

  const toKeep = new Set(
    unwrapped.flatMap(({ path }) =>
      importPathKind(path) === "file" && !held.has(path) ? [path] : [],
    ),
  );

  let kept = 0;

  if (toKeep.size > 0) {
    progress.keeping(kept, toKeep.size);
  }

  const reads = await inPool(unwrapped, PATHS_AT_ONCE, async (listed) => {
    const read = await readListed(cell, held, listed);

    if (toKeep.has(listed.path)) {
      kept += 1;
      progress.keeping(kept, toKeep.size);
    }

    return { entry: listed.entry, read };
  });

  for (const { entry, read } of reads) {
    if (read === "unreadable") {
      progress.counted({ unreadable: 1 });
    } else if (read !== "skipped") {
      entries.push(read);

      if (read.kind === "doc") {
        notes.set(read.path, entry);
      }
    }
  }

  const plan = planImport(entries, ids);
  const settled = await settleDocs(cell, plan.docs);
  progress.planned(settled.length);
  const reader = openPlan({ docs: settled.map(({ doc }) => doc), files: plan.files });
  const batcher = createBatcher(cell, progress);

  for (const { doc, standing } of settled) {
    if (standing === "held") {
      progress.counted({ alreadySaved: 1 });
    } else if (standing === "deleted") {
      await batcher.add({ id: doc.itemId, kind: "restore" });
    } else {
      const entry = notes.get(doc.path);
      const text = entry === undefined ? null : await textOf(entry);

      const read =
        text === null
          ? null
          : importPlannedDoc(reader, doc, text, {
              newBlockId: () => crypto.randomUUID(),
              now: Date.now(),
            });

      if (read?.ok === true) {
        progress.counted({ unreadable: read.read.item.leftOut });
        await batcher.add({
          blocks: [...read.read.item.blocks],
          cover: null,
          fields: read.read.item.fields,
          folder: importFolder(dirnamePath(doc.path)),
          id: doc.itemId,
          kind: "new",
        });
      } else {
        progress.counted({ unreadable: 1 });
      }
    }
  }

  await batcher.flush();

  const named = await inChunks(
    [...new Set(plan.files.map((planned) => planned.sha))],
    async (shas) => [await cell.named(shas)],
  );

  const fileItems = planFileItems(
    plan,
    {
      attached: new Set(named.flatMap((answer) => answer.named)),
      originals: new Set(named.flatMap((answer) => answer.originals)),
    },
    ids,
    Date.now(),
  );

  progress.planned(settled.length + fileItems.length);

  for (const item of fileItems) {
    await batcher.add({
      blocks: [],
      cover: null,
      fields: item.fields,
      folder: importFolder(item.folderPath),
      id: item.itemId,
      kind: "new",
    });
  }

  await batcher.flush();
};
