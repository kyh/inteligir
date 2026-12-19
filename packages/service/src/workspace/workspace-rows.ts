import type {
  BodyBlock,
  BodyDigest,
  DerivedBody,
  ItemCard,
} from "@repo/contract/workspace/derive-item";
import { titleKey } from "@repo/contract/workspace/derive-item";
import type { WorkspaceItemFields } from "@repo/contract/workspace/workspace-item";
import { bodyBytes } from "@repo/contract/workspace/workspace-wire";
import type { DbExecutor } from "@repo/db/drizzle-client";
import type { itemSearch } from "@repo/db/workspace-schema";
import { item, itemBody, workspaceState } from "@repo/db/workspace-schema";
import { and, eq, isNull } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

import { searchVectorOf } from "../search/search-vector.ts";
import type { SearchText } from "../search/search-vector.ts";

export interface StoredItem {
  readonly id: string;
  readonly fields: WorkspaceItemFields;
  readonly card: ItemCard;
  readonly urlKey: string | null;
  readonly updatedAt: number;
  readonly seq: number;
}

export interface StoredBody {
  readonly version: number;
  readonly blocks: readonly BodyBlock[];
  readonly digest: BodyDigest;
}

type ItemRow = typeof item.$inferInsert;

export const itemRowOf = (accountId: string, stored: StoredItem) =>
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
  }) satisfies ItemRow;

const FIELD_COLUMNS = {
  aliases: item.aliases,
  author: item.author,
  coverSha: item.coverSha,
  deletedAt: item.deletedAt,
  description: item.description,
  parentId: item.parentId,
  kind: item.kind,
  lang: item.lang,
  list: item.list,
  originalName: item.originalName,
  originalSha: item.originalSha,
  pinnedAt: item.pinnedAt,
  properties: item.properties,
  published: item.published,
  reading: item.reading,
  savedAt: item.savedAt,
  site: item.site,
  title: item.title,
  url: item.url,
} satisfies Record<keyof WorkspaceItemFields, PgColumn>;

export const STORED_ITEM_COLUMNS = {
  card: item.card,
  fields: FIELD_COLUMNS,
  id: item.id,
  seq: item.seq,
  updatedAt: item.updatedAt,
  urlKey: item.urlKey,
};

export const readItem = async (db: DbExecutor, accountId: string, id: string) => {
  const [row] = await db
    .select(STORED_ITEM_COLUMNS)
    .from(item)
    .where(and(eq(item.accountId, accountId), eq(item.id, id)));

  return row ?? null;
};

export const liveItemAt = async (db: DbExecutor, accountId: string, urlKey: string) => {
  const [row] = await db
    .select(STORED_ITEM_COLUMNS)
    .from(item)
    .where(and(eq(item.accountId, accountId), eq(item.urlKey, urlKey), isNull(item.deletedAt)));

  return row ?? null;
};

export const readBodyFacts = async (db: DbExecutor, accountId: string, itemId: string) => {
  const [row] = await db
    .select({ digest: itemBody.digest, version: itemBody.version })
    .from(itemBody)
    .where(and(eq(itemBody.accountId, accountId), eq(itemBody.itemId, itemId)));

  return row ?? null;
};

const withBody = and(eq(itemBody.accountId, item.accountId), eq(itemBody.itemId, item.id));

export const readItemRow = async (db: DbExecutor, accountId: string, id: string) => {
  const [row] = await db
    .select({ ...STORED_ITEM_COLUMNS, bodyVersion: itemBody.version })
    .from(item)
    .innerJoin(itemBody, withBody)
    .where(and(eq(item.accountId, accountId), eq(item.id, id)));

  if (row === undefined) {
    return null;
  }

  const { bodyVersion, ...stored } = row;

  return { bodyVersion, item: stored } satisfies {
    readonly item: StoredItem;
    readonly bodyVersion: number;
  } | null;
};

export const readItemWhole = async (db: DbExecutor, accountId: string, id: string) => {
  const [row] = await db
    .select({ ...STORED_ITEM_COLUMNS, blocks: itemBody.blocks, bodyVersion: itemBody.version })
    .from(item)
    .innerJoin(itemBody, withBody)
    .where(and(eq(item.accountId, accountId), eq(item.id, id)));

  if (row === undefined) {
    return null;
  }

  const { blocks, bodyVersion, ...stored } = row;

  return { blocks, bodyVersion, item: stored } satisfies {
    readonly item: StoredItem;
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

export const bodyRowOf = (accountId: string, itemId: string, body: StoredBody) =>
  ({
    ...body,
    accountId,
    bytes: bodyBytes(body.blocks),
    itemId,
  }) satisfies typeof itemBody.$inferInsert;

export const searchRowOf = (accountId: string, itemId: string, text: SearchText) =>
  ({
    accountId,
    itemId,
    text: text.body,
    vec: searchVectorOf(text),
  }) satisfies typeof itemSearch.$inferInsert;

export const linkRowsOf = (accountId: string, sourceId: string, links: DerivedBody["links"]) => {
  const targets = new Map(links.map((link) => [link.targetId ?? link.targetKey, link]));

  return [...targets.values()].map(({ targetId, targetKey }) => ({
    accountId,
    sourceId,
    targetId,
    targetKey,
  }));
};
