import { keptFileType } from "@repo/contract/files/file-kind";

import { refusalText } from "@repo/contract/rpc/refusal-text";
import type { FolderNode } from "@repo/contract/workspace/folder-tree";
import { exportWriter, heldShas } from "@repo/editor/headless/codec/file-export";
import { BlobReader, TextReader, ZipWriter } from "@zip.js/zip.js/lib/zip-core-native.js";

import type { ExportWorkspace, WholeFile } from "./export-workspace.ts";
import type { ExportAsk, ExportCounts, ExportNews } from "./export-news.ts";

export const EXPORT_INTERRUPTED = "The export stopped before it finished. Try again.";

const ZIP_TYPE = "application/zip";

const ITEMS_AHEAD = 4;

const STORED = { level: 0 } as const;

type Settled<A> =
  | { readonly ok: true; readonly value: A }
  | { readonly ok: false; readonly error: unknown };

const settled = async <A>(reading: Promise<A>) => {
  try {
    return { ok: true, value: await reading } satisfies Settled<A>;
  } catch (error) {
    return { error, ok: false } satisfies Settled<A>;
  }
};

const inOrderAhead = async <T, A>(
  all: readonly T[],
  ahead: number,
  read: (one: T) => Promise<A>,
  take: (answer: A) => Promise<void>,
) => {
  const queue = all.values();
  const pending: Promise<Settled<A>>[] = [];

  const startNext = () => {
    const next = queue.next();

    if (next.done !== true) {
      pending.push(settled(read(next.value)));
    }
  };

  for (let started = 0; started < ahead; started += 1) {
    startNext();
  }

  for (let reading = pending.shift(); reading !== undefined; reading = pending.shift()) {
    const answer = await reading;

    if (!answer.ok) {
      throw answer.error;
    }

    startNext();
    await take(answer.value);
  }
};

const listWorkspace = async (workspace: ExportWorkspace) => {
  const titles = new Map<string, string>();

  for (let cursor: number | null = 0; cursor !== null;) {
    const page = await workspace.listed(cursor);

    for (const { fields, id } of page.files) {
      titles.set(id, fields.title);
    }

    ({ cursor } = page);
  }

  return titles;
};

const folderNamesOf = (folders: readonly FolderNode[]) => {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));

  return ((id) => {
    const names: string[] = [];
    const seen = new Set<string>();

    for (
      let folder = id === null ? undefined : byId.get(id);
      folder !== undefined && !seen.has(folder.id);
      folder = folder.parentId === null ? undefined : byId.get(folder.parentId)
    ) {
      seen.add(folder.id);
      names.unshift(folder.title);
    }

    return names;
  }) satisfies (id: string | null) => string[];
};

const writeZip = async (
  workspace: ExportWorkspace,
  writable: WritableStream<Uint8Array>,
  counts: ExportCounts,
  tell: (news: ExportNews) => void,
) => {
  const [titles, folders] = await Promise.all([listWorkspace(workspace), workspace.folders()]);
  const folderNames = folderNamesOf(folders);
  const total = titles.size;
  tell({ kind: "writing", total, written: 0 });
  const types = new Map<string, string>();
  const missing = new Set<string>();
  const written = new Set<string>();

  const write = exportWriter({
    title: (fileId) => titles.get(fileId) ?? null,
    typeOf: (sha) => types.get(sha) ?? keptFileType(""),
  });

  const readBlob = async (sha: string) => {
    const bytes = await workspace.blob(sha);

    if (bytes === null) {
      missing.add(sha);
    } else {
      types.set(sha, keptFileType(bytes.type));
    }

    return bytes satisfies Blob | null;
  };

  const zip = new ZipWriter(writable);

  const writeOne = async (file: WholeFile, folder: readonly string[]) => {
    const read = new Map<string, Blob | null>();

    for (const sha of heldShas(file)) {
      if (!types.has(sha) && !missing.has(sha)) {
        read.set(sha, await readBlob(sha));
      }
    }

    const out = write({ ...file, folder: [...folder] });
    await zip.add(out.path, new TextReader(out.text));

    for (const { path, sha } of out.files) {
      if (!written.has(path) && !missing.has(sha)) {
        const bytes = read.get(sha) ?? (await readBlob(sha));

        if (bytes !== null) {
          await zip.add(path, new BlobReader(bytes), STORED);
          written.add(path);
        }
      }
    }

    counts.propertiesLeftOut += out.leftOut;

    return out.path;
  };

  // An owner's attachments go in a folder named after it, beside it: Trip plan.md and Trip plan/.
  const writeFile = async (file: WholeFile | null) => {
    if (file === null || file.fields.deletedAt !== null) {
      return;
    }

    const path = await writeOne(file, folderNames(file.fields.parentId));
    const attachedIds = await workspace.attachments(file.id);

    if (attachedIds.length > 0) {
      const beside = path.replace(/\.[^./]+$/u, "").split("/");

      for (const id of attachedIds) {
        const attached = await workspace.file(id);

        if (attached !== null && attached.fields.deletedAt === null) {
          await writeOne(attached, beside);
        }
      }
    }

    counts.files += 1;
    tell({ kind: "writing", total, written: counts.files });
  };

  await inOrderAhead([...titles.keys()], ITEMS_AHEAD, workspace.file, writeFile);

  // A folder's own note lands inside it under its name, Trips/Trips.md, as vault folder notes do.
  for (const folder of folders) {
    const held = await workspace.file(folder.id);

    if (held !== null && held.fields.deletedAt === null && held.blocks.length > 0) {
      await writeOne(held, [...folderNames(folder.parentId), folder.title]);
    }
  }

  counts.filesMissing = missing.size;
  await zip.close();
};

const zipTarget = async (ask: ExportAsk) => {
  if (ask.kind === "file") {
    return { writable: await ask.handle.createWritable(), zip: null } satisfies {
      writable: WritableStream<Uint8Array>;
      zip: Promise<Blob> | null;
    };
  }

  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();

  return {
    writable,
    zip: new Response(readable, { headers: { "content-type": ZIP_TYPE } }).blob(),
  } satisfies { writable: WritableStream<Uint8Array>; zip: Promise<Blob> | null };
};

export const exportWorkspace = async (
  ask: ExportAsk,
  workspace: ExportWorkspace,
  tell: (news: ExportNews) => void,
) => {
  const counts: ExportCounts = { filesMissing: 0, files: 0, propertiesLeftOut: 0 };
  tell({ kind: "listing" });

  try {
    const target = await zipTarget(ask);
    await writeZip(workspace, target.writable, counts, tell);
    tell({ counts, kind: "done", zip: target.zip === null ? null : await target.zip });
  } catch (error) {
    tell({ counts, kind: "failed", message: refusalText(error, EXPORT_INTERRUPTED) });
  }
};
