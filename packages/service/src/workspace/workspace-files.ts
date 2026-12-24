import { organized } from "@repo/contract/workspace/workspace-rules";
import type { OrganizeInput, ParentTarget } from "@repo/contract/workspace/workspace-rules";
import { fileFields, noteFields } from "@repo/contract/workspace/file-makes";
import { withReading } from "@repo/contract/workspace/file-reading";
import { fileListing, fileSummary } from "@repo/contract/workspace/file-listing";
import { changeSetPurge, file, fileBlob, purgedFile } from "@repo/db/workspace-schema";
import { and, eq, isNotNull, isNull, notExists, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { aiReadingOn } from "./ai-reading.ts";
import { dropFileBlobs, fileOf } from "./file-names.ts";
import { recordWrite, stampEntryThreads } from "./workspace-change-sets.ts";
import { noteBlocksOf } from "./workspace-codec.ts";
import { fillAsksOf } from "./workspace-fills.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";
import { parentOfTarget, withContents } from "./workspace-parents.ts";
import { ownerFor, withAttachments } from "./workspace-attachments.ts";
import { askFollowUps, writeNewFiles } from "./file-writes.ts";
import type { LiveFileRow, NewFile } from "./file-writes.ts";
import { refuse } from "./workspace-refusal.ts";
import { readFile, readFileWhole, STORED_FILE_COLUMNS } from "./workspace-rows.ts";
import type { StoredFile } from "./workspace-rows.ts";
import type { WriteScope } from "./workspace-store.ts";
import { writeFields } from "./workspace-writes.ts";
import { askFileTextAgain, isModelRead, readsText } from "./file-text-job.ts";
import { anyOf } from "./set-sql.ts";

export const writeNew = async (scope: WriteScope, made: NewFile) => {
  const [written] = await writeNewFiles(scope, [made]);

  if (written === undefined) {
    throw new Error("a write of one file answered none");
  }

  return written.ok ? written.value : refuse(written.refusal);
};

export const noteOf = async (scope: WriteScope, words: string | undefined) =>
  words === undefined || words.trim() === "" ? [] : await noteBlocksOf(scope, words);

export interface UploadInput {
  readonly id: string;
  readonly sha: string;
  readonly name: string;
  readonly note?: string | undefined;
  readonly title?: string | undefined;
  readonly ownerId?: string | undefined;
  readonly parentId: string | null;
  readonly savedAt: number;
}

export const upload = async (scope: WriteScope, input: UploadInput) => {
  const held = await fileOf(scope.tx, scope.accountId, input.sha);

  if (held === null) {
    return refuse({ kind: "blob-missing", shas: [input.sha] });
  }

  const fields = fileFields({ ...input, mime: held.mime });
  const ownerId = await ownerFor(scope, { ...input, kind: fields.kind });

  return await writeNew(scope, {
    blocks: await noteOf(scope, input.note),
    fields: { ...fields, ownerId },
    id: input.id,
  });
};

export interface CreateNoteInput {
  readonly markdown: string;
  readonly parent?: ParentTarget | undefined;
  readonly title?: string | undefined;
}

export const createNote = async (scope: WriteScope, input: CreateNoteInput) => {
  const id = mintWorkspaceId(scope.now);
  const parentId = await parentOfTarget(scope, input.parent, [id]);

  return await writeNew(scope, {
    blocks: await noteBlocksOf(scope, input.markdown),
    fields: noteFields({
      parentId: parentId ?? null,
      savedAt: scope.now,
      title: input.title ?? "",
    }),
    id,
  });
};

interface CreateFolderInput {
  readonly parent?: ParentTarget | undefined;
  readonly title: string;
}

export const createFolder = async (scope: WriteScope, input: CreateFolderInput) => {
  const id = mintWorkspaceId(scope.now);
  const parentId = await parentOfTarget(scope, input.parent, [id]);

  return await writeNew(scope, {
    blocks: [],
    fields: {
      ...noteFields({
        parentId: parentId ?? null,
        savedAt: scope.now,
        title: input.title,
      }),
      kind: "folder",
    },
    id,
  });
};

const readSelection = async ({ accountId, tx }: WriteScope, ids: readonly string[]) => {
  const unique = [...new Set(ids)];

  const rows = await tx
    .select(STORED_FILE_COLUMNS)
    .from(file)
    .where(and(eq(file.accountId, accountId), anyOf(file.id, unique)));

  const byId = new Map(rows.map((row) => [row.id, row]));
  const read: StoredFile[] = [];
  const missing: string[] = [];

  for (const id of unique) {
    const row = byId.get(id);

    if (row === undefined) {
      missing.push(id);
    } else {
      read.push(row);
    }
  }

  return { missing, read };
};

export const organizeFiles = async (scope: WriteScope, input: OrganizeInput) => {
  const { missing, read } = await readSelection(scope, input.ids);

  if (missing.length > 0) {
    return refuse({ kind: "not-found" });
  }

  const parentId = await parentOfTarget(
    scope,
    input.parent,
    read.map(({ id }) => id),
  );

  const rows: LiveFileRow[] = [];

  for (const held of read) {
    rows.push(await writeFields(scope, held, organized(held.fields, input, parentId, scope.now)));
  }

  return rows;
};

export interface CreateFileInput {
  readonly id: string;
  readonly kind: "md" | "folder";
  readonly blocks: NewFile["blocks"];
  readonly ownerId?: string | undefined;
  readonly parentId: string | null;
  readonly savedAt: number;
  readonly title: string;
}

export const createFile = async (scope: WriteScope, input: CreateFileInput) => {
  await parentOfTarget(scope, input.parentId === null ? null : { id: input.parentId }, [input.id]);

  const ownerId = await ownerFor(scope, input);

  return await writeNew(scope, {
    blocks: input.blocks,
    fields: {
      ...noteFields(input),
      kind: input.kind,
      ownerId,
    },
    id: input.id,
  });
};

export const writtenSummaries = (rows: readonly LiveFileRow[]) =>
  rows.map((row) => fileSummary(fileListing(row)));

const liveOwner = async (scope: WriteScope, ownerId: string) => {
  const owner = await readFile(scope.tx, scope.accountId, ownerId);

  return owner?.fields.deletedAt === null;
};

const recordDeletion = async (
  scope: WriteScope,
  files: readonly StoredFile[],
  deletedAt: number | null,
) => {
  const setId = files.length === 0 ? null : await scope.set();

  if (setId === null) {
    return;
  }

  for (const { fields, id } of files) {
    await recordWrite(scope, setId, {
      after: { ...fields, deletedAt },
      before: fields,
      bodyFiles: [],
      fileId: id,
    });
  }
};

/** Moves files to Deleted with their attachments. A folder named here goes without what it holds. */
export const deleteFiles = async (scope: WriteScope, ids: readonly string[]) => {
  const { accountId, now, tx } = scope;
  const { missing, read } = await readSelection(scope, await withAttachments(tx, accountId, ids));
  const live = read.filter(({ fields }) => fields.deletedAt === null);

  if (live.length > 0) {
    await recordDeletion(scope, live, now);
    await tx
      .update(file)
      .set({ deletedAt: now, seq: await scope.seq(), updatedAt: now })
      .where(
        and(
          eq(file.accountId, accountId),
          anyOf(
            file.id,
            live.map(({ id }) => id),
          ),
        ),
      );
  }

  return { deleted: read.map(({ id }) => id), missing };
};

export const deleteWithContents = async (scope: WriteScope, ids: readonly string[]) =>
  await deleteFiles(scope, await withContents(scope, ids));

interface FilesAsked {
  readonly ids: readonly string[];
  /** Left out, even when a folder in `ids` holds them. */
  readonly except?: readonly string[] | undefined;
}

export const restoreWithContents = async (scope: WriteScope, { except, ids }: FilesAsked) => {
  const inside = await withContents(scope, ids, except);
  const asked = await withAttachments(scope.tx, scope.accountId, inside);

  const { missing, read } = await readSelection(scope, asked);
  const inDeleted = read.filter(({ fields }) => fields.deletedAt !== null);

  const back = await restoreDeleted(
    scope,
    inDeleted.map(({ id }) => id),
  );

  const kept = inDeleted.filter(({ id }) => !back.has(id));

  return {
    // An attachment still in Deleted waits for its owner, so no address keeps it there.
    addressHeld: kept.flatMap(({ fields, id }) => (fields.ownerId === null ? [id] : [])),
    missing,
    restored: read.flatMap(({ fields, id }) =>
      fields.deletedAt === null || back.has(id) ? [id] : [],
    ),
  };
};

export const purgeWithContents = async (scope: WriteScope, { except, ids }: FilesAsked) => {
  const purged = await purgeFiles(scope, await withContents(scope, ids, except));
  const gone = new Set(purged);

  return { missing: [...new Set(ids)].filter((id) => !gone.has(id)), purged };
};

export const refreshFile = async (scope: WriteScope, fileId: string) => {
  const held = await readFile(scope.tx, scope.accountId, fileId);
  const fileSha = held !== null && readsText(held.fields) ? held.fields.originalSha : null;

  if (held !== null && held.fields.url === null && fileSha !== null) {
    if (isModelRead(held.fields.kind) && !(await aiReadingOn(scope.tx, scope.accountId))) {
      return refuse({ kind: "ai-reading-off" });
    }

    await askFileTextAgain(scope, fileId, fileSha);

    return await writeFields(scope, held, held.fields);
  }

  if (held === null || held.fields.url === null) {
    return refuse({ kind: "not-found" });
  }

  if (held.fields.reading.state === "pending") {
    await scope.askJobs(fillAsksOf({ before: null, fields: held.fields, id: fileId }));
  }

  return await writeFields(scope, held, withReading(held.fields, { kind: "asked" }));
};

/** Brings files back from Deleted, but for one whose address another file holds by now. */
export const restoreDeleted = async (scope: WriteScope, asked: readonly string[]) => {
  if (asked.length === 0) {
    return new Set() satisfies Set<string>;
  }

  const { accountId, now, tx } = scope;
  const ids = await withAttachments(tx, accountId, asked);

  const ranked = tx
    .select({
      id: file.id,
      ownerId: file.ownerId,
      rank: sql<number>`row_number() over (partition by ${file.urlKey} order by ${file.deletedAt} desc, ${file.id} collate "C")`.as(
        "rank",
      ),
      urlKey: file.urlKey,
    })
    .from(file)
    .where(and(eq(file.accountId, accountId), isNotNull(file.deletedAt), anyOf(file.id, ids)))
    .as("ranked");

  const live = alias(file, "live");

  const free = await tx
    .select({ id: ranked.id, ownerId: ranked.ownerId })
    .from(ranked)
    .where(
      or(
        isNull(ranked.urlKey),
        and(
          eq(ranked.rank, 1),
          notExists(
            tx
              .select({ held: sql`1` })
              .from(live)
              .where(
                and(
                  eq(live.accountId, accountId),
                  eq(live.urlKey, ranked.urlKey),
                  isNull(live.deletedAt),
                ),
              ),
          ),
        ),
      ),
    );

  const owners = new Set(free.flatMap((row) => (row.ownerId === null ? [row.id] : [])));
  const restored = new Set<string>(owners);

  // An attachment comes back only with an owner that did, or one that never left.
  for (const { id, ownerId } of free) {
    if (ownerId !== null && (owners.has(ownerId) || (await liveOwner(scope, ownerId)))) {
      restored.add(id);
    }
  }

  if (restored.size > 0) {
    const { read } = await readSelection(scope, [...restored]);
    await recordDeletion(scope, read, null);
    await tx
      .update(file)
      .set({ deletedAt: null, seq: await scope.seq(), updatedAt: now })
      .where(and(eq(file.accountId, accountId), anyOf(file.id, [...restored])));

    await askFollowUps(
      scope,
      read.map(({ fields, id }) => ({
        before: fields,
        fields: { ...fields, deletedAt: null },
        id,
      })),
    );
  }

  return restored;
};

const keepPurged = async (scope: WriteScope, fileIds: readonly string[]) => {
  const setId = await scope.set();

  if (setId === null) {
    return;
  }

  const { accountId, tx } = scope;

  const named = await tx
    .select({ fileId: fileBlob.fileId, sha256: fileBlob.sha256 })
    .from(fileBlob)
    .where(and(eq(fileBlob.accountId, accountId), anyOf(fileBlob.fileId, fileIds)));

  for (const fileId of fileIds) {
    const whole = await readFileWhole(tx, accountId, fileId);

    if (whole !== null) {
      await tx.insert(changeSetPurge).values({
        accountId,
        blobs: named.flatMap((row) => (row.fileId === fileId ? [row.sha256] : [])),
        blocks: [...whole.blocks],
        changeSetId: setId,
        fields: whole.file.fields,
        fileId,
      });
    }
  }
};

export const purgeFiles = async (scope: WriteScope, ids: readonly string[]) => {
  const { accountId, now, tx } = scope;
  const unique = await withAttachments(tx, accountId, ids);

  const inDeleted = and(
    eq(file.accountId, accountId),
    isNotNull(file.deletedAt),
    anyOf(file.id, unique),
  );

  const rows = await tx.select({ id: file.id }).from(file).where(inDeleted);
  const held = new Set(rows.map((row) => row.id));

  if (held.size > 0) {
    await keepPurged(scope, [...held]);
    const seq = await scope.seq();
    await stampEntryThreads(scope, [...held], seq);
    await dropFileBlobs(tx, accountId, [...held], now);
    await tx.insert(purgedFile).select(
      tx
        .select({
          accountId: file.accountId,
          id: file.id,
          seq: sql<number>`${seq}::bigint`.as("seq"),
        })
        .from(file)
        .where(inDeleted),
    );
    await tx.delete(file).where(inDeleted);
  }

  return unique.filter((id) => held.has(id));
};
