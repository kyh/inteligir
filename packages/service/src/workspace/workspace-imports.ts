import { urlKey } from "@repo/contract/files/file-url";
import type { IMPORT_STANDINGS } from "@repo/contract/workspace/workspace-wire";
import type { importedFileSchema } from "@repo/contract/rpc/workspace-contract";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { file, fileBlob, purgedFile } from "@repo/db/workspace-schema";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";

import { heldFolderAt, parentOfTarget } from "./workspace-parents.ts";
import { readFile } from "./workspace-rows.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";
import { restoreDeleted } from "./workspace-files.ts";
import { landFile, landNewFiles } from "./workspace-landing.ts";
import type { NewFile } from "./workspace-landing.ts";
import type { WriteScope } from "./workspace-store.ts";
import { anyOf } from "./set-sql.ts";

type ImportedFile = z.infer<typeof importedFileSchema>;

type NewImported = Extract<ImportedFile, { kind: "new" }>;

export const IMPORT_ACTOR = { kind: "import" } as const;

export const importLandedSchema = z.object({
  added: z.number(),
  alreadySaved: z.number(),
  unreadable: z.number(),
});

interface NoteStanding {
  readonly id: string;
  readonly standing: (typeof IMPORT_STANDINGS)[number];
}

const keyOf = (url: string | null) => (url === null ? null : urlKey(url));

export const settleNotes = async (
  db: DbExecutor,
  accountId: string,
  notes: readonly { readonly id: string; readonly url: string | null }[],
) => {
  const ids = notes.map(({ id }) => id);
  const keys = notes.flatMap(({ url }) => keyOf(url) ?? []);

  const [files, purged, holders] = await Promise.all([
    db
      .select({ deletedAt: file.deletedAt, id: file.id })
      .from(file)
      .where(and(eq(file.accountId, accountId), anyOf(file.id, ids))),
    db
      .select({ id: purgedFile.id })
      .from(purgedFile)
      .where(and(eq(purgedFile.accountId, accountId), anyOf(purgedFile.id, ids))),
    keys.length === 0
      ? []
      : db
          .select({ id: file.id, urlKey: file.urlKey })
          .from(file)
          .where(
            and(eq(file.accountId, accountId), isNull(file.deletedAt), anyOf(file.urlKey, keys)),
          ),
  ]);

  const deletedAt = new Map(files.map((row) => [row.id, row.deletedAt]));
  const gone = new Set(purged.map((row) => row.id));
  const holderAt = new Map(holders.map((row) => [row.urlKey, row.id]));
  const now = Date.now();

  return notes.map((note) => {
    const held = deletedAt.get(note.id);

    if (held === null) {
      return { id: note.id, standing: "held" } satisfies NoteStanding;
    }

    const key = keyOf(note.url);
    const holder = key === null ? undefined : holderAt.get(key);

    if (holder !== undefined) {
      return { id: holder, standing: "held" } satisfies NoteStanding;
    }

    if (held !== undefined) {
      return { id: note.id, standing: "deleted" } satisfies NoteStanding;
    }

    return {
      id: gone.has(note.id) ? mintWorkspaceId(now) : note.id,
      standing: "new",
    } satisfies NoteStanding;
  });
};

export const namedFiles = async (db: DbExecutor, accountId: string, shas: readonly string[]) => {
  const rows = await db
    .selectDistinct({ originalSha: file.originalSha, sha256: fileBlob.sha256 })
    .from(fileBlob)
    .innerJoin(file, and(eq(file.accountId, fileBlob.accountId), eq(file.id, fileBlob.fileId)))
    .where(
      and(eq(fileBlob.accountId, accountId), isNull(file.deletedAt), anyOf(fileBlob.sha256, shas)),
    );

  return {
    named: [...new Set(rows.map((row) => row.sha256))],
    originals: [
      ...new Set(rows.flatMap((row) => (row.originalSha === row.sha256 ? [row.sha256] : []))),
    ],
  };
};

const foldersOf = async (scope: WriteScope, made: readonly NewImported[]) => {
  const folders = new Map<string, string | null>();

  for (const path of new Set(made.flatMap(({ folder }) => folder ?? []))) {
    folders.set(path, (await parentOfTarget(scope, { path }, [])) ?? null);
  }

  return folders;
};

const heldIds = async (scope: WriteScope, made: readonly NewImported[]) => {
  const rows = await scope.tx
    .select({ id: file.id })
    .from(file)
    .where(
      and(
        eq(file.accountId, scope.accountId),
        anyOf(
          file.id,
          made.map(({ id }) => id),
        ),
      ),
    );

  return new Set(rows.map((row) => row.id)) satisfies Set<string>;
};

const folderPathOf = ({ fields, folder }: NewImported) =>
  folder === null ? fields.title : `${folder}/${fields.title}`;

/**
 * A folder's note whose folder the workspace already has becomes that folder's note, where the
 * folder has none yet, instead of a second folder of the same name.
 */
const landOnHeldFolders = async (scope: WriteScope, made: readonly NewImported[]) => {
  const landed = { alreadySaved: 0, added: 0 };
  const rest: NewImported[] = [];

  for (const each of made) {
    const heldId =
      each.fields.kind === "folder" ? await heldFolderAt(scope, folderPathOf(each)) : null;

    const before = heldId === null ? null : await readFile(scope.tx, scope.accountId, heldId);

    if (before === null) {
      rest.push(each);
    } else if (before.card.words > 0 || each.blocks.length === 0) {
      landed.alreadySaved += 1;
    } else {
      await landFile(scope, {
        before,
        body: each.blocks,
        fields: before.fields,
        fileId: before.id,
      });
      landed.added += 1;
    }
  }

  return { landed, rest };
};

const landNew = async (scope: WriteScope, asked: readonly NewImported[]) => {
  const held = await heldIds(scope, asked);

  const onHeld = await landOnHeldFolders(
    scope,
    asked.filter(({ id }) => !held.has(id)),
  );

  const made = [...asked.filter(({ id }) => held.has(id)), ...onHeld.rest];
  const seen = new Set<string>();

  const fresh = made.filter(({ id }) => {
    const first = !held.has(id) && !seen.has(id);
    seen.add(id);

    return first;
  });

  const folders = await foldersOf(scope, fresh);

  const outcomes = await landNewFiles(
    scope,
    fresh.map(
      (each) =>
        ({
          blocks: each.blocks,
          cover: each.cover,
          fields: {
            ...each.fields,
            deletedAt: null,
            ownerId: null,
            parentId: each.folder === null ? null : (folders.get(each.folder) ?? null),
          },
          id: each.id,
        }) satisfies NewFile,
    ),
  );

  const refusals = outcomes.flatMap((outcome) => (outcome.ok ? [] : [outcome.refusal]));
  const urlHeld = refusals.filter((refusal) => refusal.kind === "url-held").length;

  return {
    added: outcomes.length - refusals.length + onHeld.landed.added,
    alreadySaved: made.length - fresh.length + urlHeld + onHeld.landed.alreadySaved,
    unreadable: refusals.length - urlHeld,
  };
};

export const landImported = async (scope: WriteScope, batch: readonly ImportedFile[]) => {
  const made = batch.filter((each): each is NewImported => each.kind === "new");
  const back = batch.flatMap((each) => (each.kind === "restore" ? [each.id] : []));
  const added = made.length === 0 ? null : await landNew(scope, made);
  const restored = await restoreDeleted(scope, back);

  return {
    added: (added?.added ?? 0) + back.filter((id) => restored.has(id)).length,
    alreadySaved: (added?.alreadySaved ?? 0) + back.filter((id) => !restored.has(id)).length,
    unreadable: added?.unreadable ?? 0,
  } satisfies z.input<typeof importLandedSchema>;
};
