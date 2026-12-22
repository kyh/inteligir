import { docStem } from "@repo/contract/knowledge/doc-file";
import { basenamePath, dirnamePath } from "@repo/contract/knowledge/folder-path";
import { BLOB_MAX_BYTES } from "@repo/contract/workspace/workspace-blobs";
import { fileSha } from "@repo/contract/workspace/file-sha";
import {
  fileTypeOf,
  importPathKind,
  importPlannedDoc,
  openPlan,
  planAssetFiles,
  planImport,
  unwrapExport,
  withoutExportIds,
} from "@repo/editor/headless/codec/import-plan";
import type { ImportEntry, PlanIds, PlannedDoc } from "@repo/editor/headless/codec/import-plan";
import { frontmatterEnd } from "@repo/editor/headless/markdown/frontmatter";
import { lfOnly } from "@repo/editor/headless/markdown/md-read";
import { noteFields, importedFields } from "@repo/contract/workspace/file-makes";
import { BlobReader, ZipReader } from "@zip.js/zip.js/lib/zip-core-native.js";

import {
  createBatcher,
  importFolder,
  importFileId,
  ImportStoppedError,
  inChunks,
  inPool,
} from "./import-writes.ts";
import type {
  ImportWorkspace,
  ImportedFile,
  ImportProgress,
  ImportReader,
  SettledNote,
} from "./import-writes.ts";
import {
  csvRow,
  csvTable,
  dirsOf,
  folderNoteOf,
  isCsvPath,
  withoutPropertyLines,
  withTags,
} from "./import-layout.ts";
import type { CsvTable } from "./import-layout.ts";

export const NOT_A_ZIP =
  "This file isn't a zip of notes. Choose a .zip of a folder of notes, a Markdown, CSV or web page file.";

const NOTE_MAX_BYTES = 1024 * 1024;

export const PATHS_AT_ONCE = 3;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

interface Listed {
  readonly path: string;
  readonly size: number;
  readonly crc: number | undefined;
  readonly bytes: () => Promise<Uint8Array<ArrayBuffer> | null>;
}

const listZip = async (file: Blob) => {
  try {
    const entries = await new ZipReader(new BlobReader(file)).getEntries();

    return entries.flatMap((entry) =>
      entry.directory
        ? []
        : [
            {
              bytes: async () => new Uint8Array(await entry.arrayBuffer()),
              crc: entry.crc32,
              path: entry.filename,
              size: entry.uncompressedSize,
            } satisfies Listed,
          ],
    );
  } catch {
    return null;
  }
};

const ZIP_MAGIC = [0x50, 0x4b];

const isZip = async (file: Blob) => {
  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());

  return ZIP_MAGIC.every((byte, index) => head[index] === byte);
};

/** A lone Markdown, CSV or web page file reads as a zip holding just it. */
const listOne = (file: Blob) => {
  const name = file instanceof File ? file.name : "";

  return importPathKind(name) === "skipped"
    ? null
    : [
        {
          bytes: async () => new Uint8Array(await file.arrayBuffer()),
          crc: file.size,
          path: name,
          size: file.size,
        } satisfies Listed,
      ];
};

const bytesOf = async (listed: Listed) => {
  try {
    return await listed.bytes();
  } catch {
    return null;
  }
};

const fileBytesOf = async (listed: Listed) =>
  listed.size > BLOB_MAX_BYTES ? null : await bytesOf(listed);

const textOf = async (listed: Listed) => {
  const bytes = listed.size > NOTE_MAX_BYTES ? null : await bytesOf(listed);

  return bytes === null ? null : decoder.decode(bytes);
};

const frontmatterOf = (text: string) => {
  const lines = lfOnly(text);

  return lines.slice(0, frontmatterEnd(lines) ?? 0);
};

const heldFiles = async (workspace: ImportWorkspace, listing: readonly Listed[]) => {
  const files = listing.filter(({ path }) => importPathKind(path) === "file");

  const hashed = await inPool(files, PATHS_AT_ONCE, async (listed) => {
    const { path } = listed;
    const bytes = await fileBytesOf(listed);

    return bytes === null ? [] : [{ path, sha: fileSha(bytes) }];
  });

  const shas = hashed.flat();

  const named = new Set(
    await inChunks([...new Set(shas.map(({ sha }) => sha))], async (chunk) => {
      const answer = await workspace.named(chunk);

      return answer.named;
    }),
  );

  return new Map(
    shas.flatMap(({ path, sha }) => (named.has(sha) ? [[path, sha]] : [])),
  ) satisfies ReadonlyMap<string, string>;
};

const readListed: (
  workspace: ImportWorkspace,
  held: ReadonlyMap<string, string>,
  listed: Listed,
) => Promise<ImportEntry | "skipped" | "unreadable"> = async (
  workspace: ImportWorkspace,
  held: ReadonlyMap<string, string>,
  listed: Listed,
) => {
  const { path } = listed;
  const kind = importPathKind(path);

  switch (kind) {
    case "skipped": {
      return kind;
    }

    case "doc": {
      const text = await textOf(listed);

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

      const bytes = await fileBytesOf(listed);
      const sha = bytes === null ? null : await workspace.keep(bytes, fileTypeOf(path));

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

const settleDocs = async (workspace: ImportWorkspace, docs: readonly PlannedDoc[]) =>
  await inChunks(docs, async (chunk) => {
    const notes = await workspace.settle(chunk.map((doc) => ({ id: doc.fileId, url: doc.url })));

    return chunk.map((doc, index) => {
      const note = notes[index];

      if (note === undefined) {
        throw new Error("the workspace answered fewer notes than it was asked about");
      }

      return { doc: { ...doc, fileId: note.id }, status: note.status };
    });
  });

const listingOf = async (file: Blob) => ((await isZip(file)) ? await listZip(file) : listOne(file));

interface Table {
  readonly path: string;
  readonly table: CsvTable;
}

const readTables = async (listed: readonly Listed[], progress: ImportProgress) => {
  const tables: Table[] = [];

  for (const one of listed) {
    const text = await textOf(one);
    const table = text === null ? null : csvTable(text);

    if (table === null) {
      progress.counted({ unreadable: 1 });
    } else {
      tables.push({ path: one.path, table });
    }
  }

  return tables;
};

const tableFolder = (path: string) => path.replace(/(?:_all)?\.csv$/iu, "");

/** A table beside a folder of pages holds those pages' properties, one row a page by its title. */
const rowsByFolder = (tables: readonly Table[], dirs: ReadonlySet<string>) =>
  new Map(
    tables.flatMap(({ path, table }) =>
      dirs.has(tableFolder(path))
        ? [
            [
              tableFolder(path),
              {
                keys: new Set(table.header),
                rows: new Map(table.rows.map((row) => [(row[0] ?? "").trim(), row])),
                table,
              },
            ] as const,
          ]
        : [],
    ),
  );

const placedDepth = ({ folderNote }: { readonly folderNote: string | null }) =>
  folderNote === null ? Infinity : folderNote.split("/").length;

interface Placed {
  readonly doc: PlannedDoc;
  readonly status: SettledNote["status"];
  readonly folderNote: string | null;
}

interface DocContext {
  readonly reader: ReturnType<typeof openPlan>;
  readonly notes: ReadonlyMap<string, Listed>;
  readonly rowTables: ReturnType<typeof rowsByFolder>;
  readonly progress: ImportProgress;
}

const rowOf = (context: DocContext, doc: PlannedDoc) => {
  const rows = context.rowTables.get(dirnamePath(doc.path));
  const row = rows?.rows.get(doc.title) ?? rows?.rows.get(docStem(doc.path));

  return rows === undefined || row === undefined ? null : { row, rows };
};

const docFile = async (context: DocContext, { doc, folderNote }: Placed) => {
  const listed = context.notes.get(doc.path);
  const row = rowOf(context, doc);
  const written = listed === undefined ? null : await textOf(listed);

  const text =
    written === null || row === null ? written : withoutPropertyLines(written, row.rows.keys);

  const read =
    text === null
      ? null
      : importPlannedDoc(context.reader, doc, text, {
          newBlockId: () => crypto.randomUUID(),
          now: Date.now(),
        });

  if (read?.ok !== true) {
    context.progress.counted({ unreadable: 1 });

    return null;
  }

  const { fields } = read.read.file;
  const fromRow = row === null ? {} : csvRow(row.rows.table, row.row).properties;
  const properties = withTags({ ...fromRow, ...fields.properties });
  context.progress.counted({ unreadable: read.read.file.leftOut });

  return {
    blocks: [...read.read.file.blocks],
    cover: null,
    fields:
      folderNote === null
        ? { ...fields, properties }
        : { ...fields, kind: "folder", properties, title: basenamePath(folderNote), url: null },
    folder: importFolder(dirnamePath(folderNote ?? doc.path)),
    id: doc.fileId,
    kind: "new",
  } satisfies ImportedFile;
};

const readEntries = async (
  workspace: ImportWorkspace,
  progress: ImportProgress,
  listing: readonly Listed[],
) => {
  const entries: ImportEntry[] = [];
  const notes = new Map<string, Listed>();
  const held = await heldFiles(workspace, listing);
  const sentUp = ({ path }: Listed) => importPathKind(path) === "file" && !held.has(path);
  const toKeep = listing.filter(sentUp).length;
  let kept = 0;

  if (toKeep > 0) {
    progress.keeping(kept, toKeep);
  }

  const reads = await inPool(listing, PATHS_AT_ONCE, async (listed) => {
    const read = await readListed(workspace, held, listed);

    if (sentUp(listed)) {
      kept += 1;
      progress.keeping(kept, toKeep);
    }

    return { listed, read };
  });

  for (const { listed, read } of reads) {
    if (read === "unreadable") {
      progress.counted({ unreadable: 1 });
    } else if (read !== "skipped") {
      entries.push(read);

      if (read.kind === "doc") {
        notes.set(read.path, listed);
      }
    }
  }

  return { entries, notes };
};

const placedDocs = (settled: readonly Omit<Placed, "folderNote">[], dirs: ReadonlySet<string>) => {
  const noted = new Set<string>();

  const folderOf = (doc: PlannedDoc) => {
    const folder = folderNoteOf(doc.path, dirs);

    if (folder === null || noted.has(folder)) {
      return null;
    }

    noted.add(folder);

    return folder;
  };

  return settled
    .map((one) => ({ ...one, folderNote: folderOf(one.doc) }))
    .toSorted((one, other) => placedDepth(one) - placedDepth(other));
};

const rowNotes = (tables: readonly Table[], fingerprint: string, now: number) =>
  tables.flatMap(({ path, table }) =>
    table.rows.map((row, index) => {
      const { properties, title } = csvRow(table, row);

      return {
        blocks: [],
        cover: null,
        fields: importedFields({
          ...noteFields({ parentId: null, savedAt: now, title }),
          properties,
        }),
        folder: importFolder(tableFolder(path)),
        id: importFileId(fingerprint, `${path}#${String(index)}`),
        kind: "new",
      } satisfies ImportedFile;
    }),
  );

const uploadAssets = async (
  workspace: ImportWorkspace,
  batcher: ReturnType<typeof createBatcher>,
  plan: ReturnType<typeof planImport>,
  ids: PlanIds,
) => {
  const named = await inChunks(
    [...new Set(plan.assets.map((planned) => planned.sha))],
    async (shas) => [await workspace.named(shas)],
  );

  const assetFiles = planAssetFiles(
    plan,
    {
      attached: new Set(named.flatMap((answer) => answer.named)),
      originals: new Set(named.flatMap((answer) => answer.originals)),
    },
    ids,
    Date.now(),
  );

  for (const asset of assetFiles) {
    await batcher.add({
      blocks: [],
      cover: null,
      fields: asset.fields,
      folder: importFolder(asset.folderPath),
      id: asset.fileId,
      kind: "new",
    });
  }

  return assetFiles.length;
};

export const readNotes: ImportReader = async (file, workspace, progress) => {
  const listing = await listingOf(file);

  if (listing === null) {
    throw new ImportStoppedError(NOT_A_ZIP);
  }

  const fingerprint = fileSha(
    encoder.encode(JSON.stringify(listing.map(({ crc, path, size }) => [path, crc, size]))),
  );

  const ids: PlanIds = { newFileId: (path) => importFileId(fingerprint, path) };

  const cleaned = unwrapExport(listing).map((listed) => ({
    ...listed,
    path: withoutExportIds(listed.path),
  }));

  const dirs = dirsOf(cleaned.map(({ path }) => path));

  const tables = await readTables(
    cleaned.filter(({ path }) => isCsvPath(path)),
    progress,
  );

  const rowTables = rowsByFolder(tables, dirs);
  const lone = tables.filter(({ path }) => !rowTables.has(tableFolder(path)));
  const loneRows = rowNotes(lone, fingerprint, Date.now());

  const { entries, notes } = await readEntries(
    workspace,
    progress,
    cleaned.filter(({ path }) => !isCsvPath(path)),
  );

  const plan = planImport(entries, ids);
  const settled = await settleDocs(workspace, plan.docs);
  progress.planned(settled.length + loneRows.length);
  const reader = openPlan({ docs: settled.map(({ doc }) => doc), assets: plan.assets });
  const batcher = createBatcher(workspace, progress);
  const context: DocContext = { notes, progress, reader, rowTables };
  let writtenDepth = 0;

  for (const placed of placedDocs(settled, dirs)) {
    // A folder's note lands as the folder itself, before anything inside it, a level at a time.
    if (placedDepth(placed) !== writtenDepth) {
      await batcher.flush();
      writtenDepth = placedDepth(placed);
    }

    if (placed.status === "held") {
      progress.counted({ alreadySaved: 1 });
    } else if (placed.status === "deleted") {
      await batcher.add({ id: placed.doc.fileId, kind: "restore" });
    } else {
      const made = await docFile(context, placed);

      if (made !== null) {
        await batcher.add(made);
      }
    }
  }

  for (const row of loneRows) {
    await batcher.add(row);
  }

  await batcher.flush();
  const assets = await uploadAssets(workspace, batcher, plan, ids);
  progress.planned(settled.length + loneRows.length + assets);
  await batcher.flush();
};
