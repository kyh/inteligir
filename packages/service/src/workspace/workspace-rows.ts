import type {
  BodyBlock,
  BodyDigest,
  DerivedBody,
  FileCard,
} from "@repo/contract/workspace/derive-file";
import { titleKey } from "@repo/contract/workspace/derive-file";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { bodyBytes } from "@repo/contract/workspace/workspace-wire";
import type { DbExecutor } from "@repo/db/drizzle-client";
import type { fileSearch } from "@repo/db/workspace-schema";
import { file, fileBody, workspaceState } from "@repo/db/workspace-schema";
import { and, eq, isNull } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

import { searchVectorOf } from "../search/search-vector.ts";
import type { SearchText } from "../search/search-vector.ts";

export interface StoredFile {
  readonly id: string;
  readonly fields: WorkspaceFileFields;
  readonly card: FileCard;
  readonly urlKey: string | null;
  readonly updatedAt: number;
  readonly seq: number;
}

export interface StoredBody {
  readonly version: number;
  readonly blocks: readonly BodyBlock[];
  readonly digest: BodyDigest;
}

type FileRow = typeof file.$inferInsert;

export const fileRowOf = (accountId: string, stored: StoredFile) =>
  ({
    ...stored.fields,
    accountId,
    aliasKeys: [...new Set(stored.fields.aliases.map((alias) => titleKey(alias)))].filter(
      (key) => key !== "",
    ),
    card: stored.card,
    id: stored.id,
    seq: stored.seq,
    titleKey: titleKey(stored.card.title),
    titleSort: stored.card.title.toLowerCase(),
    updatedAt: stored.updatedAt,
    urlKey: stored.urlKey,
  }) satisfies FileRow;

const FIELD_COLUMNS = {
  aliases: file.aliases,
  author: file.author,
  coverSha: file.coverSha,
  deletedAt: file.deletedAt,
  description: file.description,
  parentId: file.parentId,
  kind: file.kind,
  lang: file.lang,
  list: file.list,
  originalName: file.originalName,
  originalSha: file.originalSha,
  ownerId: file.ownerId,
  pinnedAt: file.pinnedAt,
  properties: file.properties,
  published: file.published,
  reading: file.reading,
  savedAt: file.savedAt,
  site: file.site,
  title: file.title,
  url: file.url,
} satisfies Record<keyof WorkspaceFileFields, PgColumn>;

export const STORED_FILE_COLUMNS = {
  card: file.card,
  fields: FIELD_COLUMNS,
  id: file.id,
  seq: file.seq,
  updatedAt: file.updatedAt,
  urlKey: file.urlKey,
};

export const readFile = async (db: DbExecutor, accountId: string, id: string) => {
  const [row] = await db
    .select(STORED_FILE_COLUMNS)
    .from(file)
    .where(and(eq(file.accountId, accountId), eq(file.id, id)));

  return row ?? null;
};

export const liveFileAt = async (db: DbExecutor, accountId: string, urlKey: string) => {
  const [row] = await db
    .select(STORED_FILE_COLUMNS)
    .from(file)
    .where(and(eq(file.accountId, accountId), eq(file.urlKey, urlKey), isNull(file.deletedAt)));

  return row ?? null;
};

export const readBodyFacts = async (db: DbExecutor, accountId: string, fileId: string) => {
  const [row] = await db
    .select({ digest: fileBody.digest, version: fileBody.version })
    .from(fileBody)
    .where(and(eq(fileBody.accountId, accountId), eq(fileBody.fileId, fileId)));

  return row ?? null;
};

const withBody = and(eq(fileBody.accountId, file.accountId), eq(fileBody.fileId, file.id));

export const readFileRow = async (db: DbExecutor, accountId: string, id: string) => {
  const [row] = await db
    .select({ ...STORED_FILE_COLUMNS, bodyVersion: fileBody.version })
    .from(file)
    .innerJoin(fileBody, withBody)
    .where(and(eq(file.accountId, accountId), eq(file.id, id)));

  if (row === undefined) {
    return null;
  }

  const { bodyVersion, ...stored } = row;

  return { bodyVersion, file: stored } satisfies {
    readonly file: StoredFile;
    readonly bodyVersion: number;
  } | null;
};

export const readFileWhole = async (db: DbExecutor, accountId: string, id: string) => {
  const [row] = await db
    .select({ ...STORED_FILE_COLUMNS, blocks: fileBody.blocks, bodyVersion: fileBody.version })
    .from(file)
    .innerJoin(fileBody, withBody)
    .where(and(eq(file.accountId, accountId), eq(file.id, id)));

  if (row === undefined) {
    return null;
  }

  const { blocks, bodyVersion, ...stored } = row;

  return { blocks, bodyVersion, file: stored } satisfies {
    readonly file: StoredFile;
    readonly blocks: readonly BodyBlock[];
    readonly bodyVersion: number;
  } | null;
};

export const workspaceHead = async (db: DbExecutor, accountId: string) => {
  const [row] = await db
    .select({ head: workspaceState.head })
    .from(workspaceState)
    .where(eq(workspaceState.accountId, accountId));

  return row?.head ?? 0;
};

export const bodyRowOf = (accountId: string, fileId: string, body: StoredBody) =>
  ({
    ...body,
    accountId,
    bytes: bodyBytes(body.blocks),
    fileId,
  }) satisfies typeof fileBody.$inferInsert;

export const searchRowOf = (accountId: string, fileId: string, text: SearchText) =>
  ({
    accountId,
    fileId,
    text: text.body,
    vec: searchVectorOf(text),
  }) satisfies typeof fileSearch.$inferInsert;

export const linkRowsOf = (accountId: string, sourceId: string, links: DerivedBody["links"]) => {
  const targets = new Map(links.map((link) => [link.targetId ?? link.targetKey, link]));

  return [...targets.values()].map(({ targetId, targetKey }) => ({
    accountId,
    sourceId,
    targetId,
    targetKey,
  }));
};
