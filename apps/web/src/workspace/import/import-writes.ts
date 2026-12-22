import { importedFileSchema } from "@repo/contract/rpc/workspace-contract";
import type { IMPORT_STATUSES } from "@repo/contract/workspace/workspace-wire";
import { utf8ByteLength } from "@repo/contract/bytes";
import { fileSha } from "@repo/contract/workspace/file-sha";
import {
  BODY_MAX_BYTES,
  bodyBytes,
  BULK_FILES_MAX,
  FOLDER_NAME_MAX,
  folderPathNames,
} from "@repo/contract/workspace/workspace-wire";
import type { z } from "zod";

import type { ImportCounts, ImportNews } from "./import-news.ts";

export type ImportedFile = z.infer<typeof importedFileSchema>;

export interface SettledNote {
  readonly id: string;
  readonly status: (typeof IMPORT_STATUSES)[number];
}

interface NamedFiles {
  readonly named: readonly string[];
  readonly originals: readonly string[];
}

export interface ImportWorkspace {
  readonly settle: (
    notes: readonly { readonly id: string; readonly url: string | null }[],
  ) => Promise<readonly SettledNote[]>;
  readonly named: (shas: readonly string[]) => Promise<NamedFiles>;
  readonly write: (files: readonly ImportedFile[]) => Promise<ImportCounts>;
  readonly keep: (bytes: Uint8Array<ArrayBuffer>, mime: string) => Promise<string | null>;
}

export class ImportStoppedError extends Error {
  override name = "ImportStoppedError";
}

export const WORKSPACE_FULL =
  "Your workspace is full, so the import stopped. Free some room and import again.";

export interface ImportProgress {
  readonly keeping: (kept: number, total: number) => void;
  readonly planned: (total: number) => void;
  readonly counted: (more: Partial<ImportCounts>) => void;
  readonly written: (more: ImportCounts) => void;
}

export type ImportReader = (
  file: Blob,
  workspace: ImportWorkspace,
  progress: ImportProgress,
) => Promise<void>;

type ProgressPhase =
  | { readonly kind: "reading" }
  | { readonly kind: "keeping"; readonly kept: number; readonly total: number }
  | { readonly kind: "writing"; readonly total: number };

const newsOf = (phase: ProgressPhase, counts: ImportCounts) =>
  (phase.kind === "writing"
    ? { counts, kind: "writing", total: phase.total }
    : phase) satisfies ImportNews;

export const importProgress = (tell: (news: ImportNews) => void) => {
  let counts: ImportCounts = { added: 0, alreadySaved: 0, unreadable: 0 };
  let phase: ProgressPhase = { kind: "reading" };

  const counted = (more: Partial<ImportCounts>) => {
    counts = {
      added: counts.added + (more.added ?? 0),
      alreadySaved: counts.alreadySaved + (more.alreadySaved ?? 0),
      unreadable: counts.unreadable + (more.unreadable ?? 0),
    };
  };

  const moved = (next: ProgressPhase) => {
    phase = next;
    tell(newsOf(phase, counts));
  };

  const progress: ImportProgress = {
    counted,
    keeping: (kept, total) => {
      moved({ kind: "keeping", kept, total });
    },
    written: (more) => {
      counted(more);
      tell(newsOf(phase, counts));
    },
    planned: (total) => {
      moved({ kind: "writing", total });
    },
  };

  return { counts: () => counts, progress };
};

const encoder = new TextEncoder();

export const importFileId = (fingerprint: string, path: string) => {
  const hex = fileSha(encoder.encode(`${fingerprint}\n${path}`));
  const variant = "89ab".charAt(Number.parseInt(hex.charAt(16), 16) % 4);

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `8${hex.slice(13, 16)}`,
    `${variant}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
};

const BATCH_MAX_BYTES = 4 * 1024 * 1024;

export const importFolder = (path: string) => {
  const names = folderPathNames(path).map((name) => name.slice(0, FOLDER_NAME_MAX).trim());

  return names.length === 0 ? null : names.join("/");
};

export const inChunks = async <T, A>(
  all: readonly T[],
  ask: (chunk: readonly T[]) => Promise<readonly A[]>,
) => {
  const answers: A[] = [];

  for (let start = 0; start < all.length; start += BULK_FILES_MAX) {
    answers.push(...(await ask(all.slice(start, start + BULK_FILES_MAX))));
  }

  return answers;
};

export const inPool = async <T, A>(
  all: readonly T[],
  size: number,
  read: (one: T) => Promise<A>,
) => {
  const queue = all.entries();
  const answers: (readonly [number, A])[] = [];
  const failures: { readonly error: unknown }[] = [];

  const lane = async () => {
    while (failures.length === 0) {
      const next = queue.next();

      if (next.done === true) {
        return;
      }

      const [index, one] = next.value;

      try {
        answers.push([index, await read(one)]);
      } catch (error) {
        failures.push({ error });
      }
    }
  };

  await Promise.all(
    Array.from({ length: size }, async () => {
      await lane();
    }),
  );
  const [failure] = failures;

  if (failure !== undefined) {
    throw failure.error;
  }

  return answers.toSorted(([one], [other]) => one - other).map(([, answer]) => answer);
};

interface Batcher {
  readonly add: (file: ImportedFile) => Promise<void>;
  readonly flush: () => Promise<void>;
}

export const createBatcher = (workspace: ImportWorkspace, progress: ImportProgress) => {
  let batch: ImportedFile[] = [];
  let bytes = 0;

  const flush = async () => {
    if (batch.length === 0) {
      return;
    }

    const sent = batch;
    batch = [];
    bytes = 0;
    progress.written(await workspace.write(sent));
  };

  const add = async (file: ImportedFile) => {
    const parsed = importedFileSchema.safeParse(file);

    if (!parsed.success) {
      progress.counted({ unreadable: 1 });

      return;
    }

    if (parsed.data.kind === "new" && bodyBytes(parsed.data.blocks) > BODY_MAX_BYTES) {
      progress.counted({ unreadable: 1 });

      return;
    }

    const size = utf8ByteLength(JSON.stringify(parsed.data));

    if (batch.length >= BULK_FILES_MAX || (batch.length > 0 && bytes + size > BATCH_MAX_BYTES)) {
      await flush();
    }

    batch.push(parsed.data);
    bytes += size;
  };

  return { add, flush } satisfies Batcher;
};
