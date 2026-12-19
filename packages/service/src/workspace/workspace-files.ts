import { organized } from "@repo/contract/workspace/cell-rules";
import type { OrganizeInput, ParentTarget } from "@repo/contract/workspace/cell-rules";
import { fileFields, noteFields } from "@repo/contract/workspace/file-makes";
import { withReading } from "@repo/contract/workspace/file-reading";
import { sameJson } from "@repo/contract/workspace/canonical-json";
import type { ListSettings } from "@repo/contract/workspace/workspace-file";
import { renamedProperties } from "@repo/contract/workspace/list-settings";
import type { PropertyRename } from "@repo/contract/workspace/list-settings";
import { fileListing, fileSummary } from "@repo/contract/workspace/workspace-index";
import { changeSetPurge, file, fileBlob, purgedFile } from "@repo/db/workspace-schema";
import { and, eq, isNotNull, isNull, notExists, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { dropFileBlobs, fileOf } from "./file-names.ts";
import { stampEntryThreads } from "./workspace-change-sets.ts";
import { noteBlocksOf } from "./workspace-codec.ts";
import { askAutoFile } from "./auto-file-job.ts";
import { fillAsksOf } from "./workspace-fills.ts";
import { compareText } from "@repo/contract/workspace/order-key";

import { mintWorkspaceId } from "./workspace-ids.ts";
import { containersUnder, parentOfTarget } from "./workspace-parents.ts";
import { ownerFor, withAttachments } from "./workspace-attachments.ts";
import { askFollowUps, landNewFiles } from "./workspace-landing.ts";
import type { LiveFileRow, NewFile } from "./workspace-landing.ts";
import { refuse, RefusedWriteError } from "./workspace-refusal.ts";
import { readFile, readFileWhole, STORED_FILE_COLUMNS } from "./workspace-rows.ts";
import type { StoredFile } from "./workspace-rows.ts";
import type { WriteScope } from "./workspace-store.ts";
import { landFields } from "./workspace-writes.ts";
import { askFileTextAgain, readsText } from "./file-text-job.ts";
import { anyOf } from "./set-sql.ts";

export const landNew = async (scope: WriteScope, made: NewFile) => {
  const [landed] = await landNewFiles(scope, [made]);

  if (landed === undefined) {
    throw new Error("a landing of one file answered none");
  }

  return landed.ok ? landed.value : refuse(landed.refusal);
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

  const made = await landNew(scope, {
    blocks: await noteOf(scope, input.note),
    fields: { ...fields, ownerId },
    id: input.id,
  });

  if (ownerId === null) {
    await askAutoFile(scope, made.id);
  }

  return made;
};

export interface CreateNoteInput {
  readonly markdown: string;
  readonly parent?: ParentTarget | undefined;
  readonly title?: string | undefined;
}

export const createNote = async (scope: WriteScope, input: CreateNoteInput) => {
  const id = mintWorkspaceId(scope.now);
  const parentId = await parentOfTarget(scope, input.parent, [{ id, kind: "md" }]);

  return await landNew(scope, {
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
  readonly list?: ListSettings | undefined;
  readonly parent?: ParentTarget | undefined;
  readonly title: string;
}

export const createFolder = async (scope: WriteScope, input: CreateFolderInput) => {
  const id = mintWorkspaceId(scope.now);
  const parentId = await parentOfTarget(scope, input.parent, [{ id, kind: "folder" }]);

  return await landNew(scope, {
    blocks: [],
    fields: {
      ...noteFields({
        parentId: parentId ?? null,
        savedAt: scope.now,
        title: input.title,
      }),
      kind: "folder",
      list: input.list ?? null,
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
    read.map(({ fields, id }) => ({ id, kind: fields.kind })),
  );

  const landed: LiveFileRow[] = [];

  for (const held of read) {
    landed.push(await landFields(scope, held, organized(held.fields, input, parentId, scope.now)));
  }

  return landed;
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
  await parentOfTarget(scope, input.parentId === null ? null : { id: input.parentId }, [
    { id: input.id, kind: input.kind },
  ]);

  const ownerId = await ownerFor(scope, input);

  return await landNew(scope, {
    blocks: input.blocks,
    fields: {
      ...noteFields(input),
      kind: input.kind,
      list: null,
      ownerId,
    },
    id: input.id,
  });
};

export interface SetListInput {
  readonly id: string;
  readonly list: ListSettings;
  readonly renames: readonly PropertyRename[];
}

export const setList = async (scope: WriteScope, input: SetListInput) => {
  const held = await readFile(scope.tx, scope.accountId, input.id);

  if (held === null) {
    return refuse({ kind: "not-found" });
  }

  if (held.fields.kind !== "folder" || held.fields.deletedAt !== null) {
    return refuse({ kind: "conflict" });
  }

  if (input.renames.length > 0) {
    const children = await scope.tx
      .select(STORED_FILE_COLUMNS)
      .from(file)
      .where(and(eq(file.accountId, scope.accountId), eq(file.parentId, input.id)));

    for (const child of children) {
      const properties = renamedProperties(child.fields.properties, input.renames);

      if (!sameJson(properties, child.fields.properties)) {
        await landFields(scope, child, { ...child.fields, properties });
      }
    }
  }

  return await landFields(scope, held, { ...held.fields, list: input.list });
};

export const landedSummaries = (rows: readonly LiveFileRow[]) =>
  rows.map((row) => fileSummary(fileListing(row)));

interface BulkAnswer {
  readonly changed: string[];
  readonly missing: string[];
  readonly addressHeld: string[];
}

const deletedLastFirst = (a: StoredFile, b: StoredFile) =>
  (b.fields.deletedAt ?? 0) - (a.fields.deletedAt ?? 0) || compareText(a.id, b.id);

export const setDeleted = async (
  scope: WriteScope,
  input: { readonly ids: readonly string[]; readonly deleted: boolean },
) => {
  const changed: string[] = [];
  const addressHeld: string[] = [];

  const asked = await withAttachments(
    scope.tx,
    scope.accountId,
    input.deleted ? await containersUnder(scope, input.ids) : input.ids,
  );

  const { missing, read } = await readSelection(scope, asked);
  const ordered = input.deleted ? read : read.toSorted(deletedLastFirst);

  for (const held of ordered) {
    const fileId = held.id;

    if ((held.fields.deletedAt !== null) === input.deleted) {
      changed.push(fileId);
    } else {
      try {
        await landFields(scope, held, {
          ...held.fields,
          deletedAt: input.deleted ? scope.now : null,
        });
        changed.push(fileId);
      } catch (error) {
        if (!(error instanceof RefusedWriteError) || error.refusal.kind !== "url-held") {
          throw error;
        }

        addressHeld.push(fileId);
      }
    }
  }

  return { addressHeld, changed, missing } satisfies BulkAnswer;
};

export const refreshFile = async (scope: WriteScope, fileId: string) => {
  const held = await readFile(scope.tx, scope.accountId, fileId);
  const fileSha = held !== null && readsText(held.fields) ? held.fields.originalSha : null;

  if (held !== null && held.fields.url === null && fileSha !== null) {
    await askFileTextAgain(scope, fileId, fileSha);

    return await landFields(scope, held, held.fields);
  }

  if (held === null || held.fields.url === null) {
    return refuse({ kind: "not-found" });
  }

  if (held.fields.reading.state === "pending") {
    await scope.askJobs(fillAsksOf({ before: null, fields: held.fields, id: fileId }));
  }

  return await landFields(scope, held, withReading(held.fields, { kind: "asked" }));
};

export const restoreDeleted = async (scope: WriteScope, asked: readonly string[]) => {
  if (asked.length === 0) {
    return new Set() satisfies Set<string>;
  }

  const { accountId, now, tx } = scope;
  const ids = await withAttachments(tx, accountId, asked);

  const ranked = tx
    .select({
      id: file.id,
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
    .select({ id: ranked.id })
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

  const restored = new Set(free.map((row) => row.id));

  if (restored.size > 0) {
    const seq = await scope.seq();

    const back = await tx
      .update(file)
      .set({ deletedAt: null, seq, updatedAt: now })
      .where(and(eq(file.accountId, accountId), anyOf(file.id, [...restored])))
      .returning({
        deletedAt: file.deletedAt,
        id: file.id,
        kind: file.kind,
        originalSha: file.originalSha,
        reading: file.reading,
        url: file.url,
      });

    await askFollowUps(
      scope,
      back.map(({ id, ...fields }) => ({ before: null, fields, id })),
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
        blocks: [...whole.blocks],
        changeSetId: setId,
        fields: whole.file.fields,
        files: named.flatMap((row) => (row.fileId === fileId ? [row.sha256] : [])),
        fileId,
      });
    }
  }
};

export const purgeFiles = async (scope: WriteScope, ids: readonly string[]) => {
  const { accountId, now, tx } = scope;
  const asked = [...new Set(ids)];
  const unique = await withAttachments(tx, accountId, asked);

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

  return {
    missing: asked.filter((id) => !held.has(id)),
    purged: unique.filter((id) => held.has(id)),
  };
};
