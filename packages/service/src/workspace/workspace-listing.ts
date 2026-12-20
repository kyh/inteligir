import { CONTAINER_KINDS, FILE_KINDS } from "@repo/contract/files/file-kind";
import type { FileKind } from "@repo/contract/files/file-kind";
import { FileTree } from "@repo/contract/workspace/file-tree";
import {
  emptyKindCounts,
  filterQuery,
  fileListing,
  listedFile,
  scopeFilter,
  treeChildrenOf,
} from "@repo/contract/workspace/workspace-index";
import type {
  ListingPage,
  ListingQuery,
  ListingRow,
} from "@repo/contract/workspace/workspace-index";
import type { listingPageInputSchema, sweptSchema } from "@repo/contract/workspace/workspace-wire";
import { compareText } from "@repo/contract/workspace/order-key";
import { VIEW_ROWS_MAX } from "@repo/contract/workspace/views";
import { db as pool } from "@repo/db/drizzle-client";
import type { DbExecutor, Tx } from "@repo/db/drizzle-client";
import { SITE_OF_KEY } from "@repo/contract/workspace/listing-filter";
import { file } from "@repo/db/workspace-schema";
import {
  and,
  count,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  not,
  notExists,
  or,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";

import { likeLiteral, searchHits } from "../search/search-sql.ts";
import type { SearchHits } from "../search/search-sql.ts";
import { STORED_FILE_COLUMNS } from "./workspace-rows.ts";
import type { StoredFile } from "./workspace-rows.ts";
import { anyOf } from "./set-sql.ts";
import { propertyDefs } from "./workspace-properties.ts";
import { nearFile, nearWords } from "../meaning/meaning-sql.ts";

export const readWorkspace = async <T>(work: (tx: Tx) => Promise<T>) =>
  await pool.transaction(work, { accessMode: "read only", isolationLevel: "repeatable read" });

const ID_ORDER = sql`${file.id} collate "C"`;

const BROWSE_ORDER = {
  modified: [desc(file.pinned), desc(file.updatedAt), ID_ORDER],
  saved: [desc(file.pinned), desc(file.savedAt), ID_ORDER],
  title: [desc(file.pinned), sql`${file.titleSort} collate "C"`, ID_ORDER],
} as const;

const PARENT_KINDS = ["folder"] as const satisfies readonly FileKind[];

const CARD_TITLE = sql<string>`${file.card}->>'title'`;

const liveTree = async (db: DbExecutor, accountId: string) =>
  new FileTree(
    await db
      .select({ id: file.id, kind: file.kind, parentId: file.parentId, title: CARD_TITLE })
      .from(file)
      .where(
        and(
          eq(file.accountId, accountId),
          isNull(file.deletedAt),
          inArray(file.kind, [...PARENT_KINDS]),
        ),
      ),
  );

// Folders show in the tree and attachments with their owner, so neither lists on its own.
const notContainer = and(not(inArray(file.kind, [...CONTAINER_KINDS])), isNull(file.ownerId));

const parentFile = alias(file, "parent_file");

const atRoot = or(
  isNull(file.parentId),
  eq(file.parentId, file.id),
  notExists(
    pool
      .select({ held: sql`1` })
      .from(parentFile)
      .where(
        and(
          eq(parentFile.accountId, file.accountId),
          eq(parentFile.id, file.parentId),
          isNull(parentFile.deletedAt),
          inArray(parentFile.kind, [...PARENT_KINDS]),
        ),
      ),
  ),
);

const parentFilter = async (
  db: DbExecutor,
  accountId: string,
  parentId: string | null | undefined,
) => {
  if (parentId === undefined) {
    return;
  }

  if (parentId === null) {
    return atRoot;
  }

  const tree = await liveTree(db, accountId);
  const within = tree.subtree(parentId);

  return within.size === 0
    ? sql`false`
    : and(inArray(file.parentId, [...within]), sql`${file.parentId} <> ${file.id}`);
};

const pinnedFilter = (pinned: boolean | undefined) => {
  if (pinned === undefined) {
    return;
  }

  return pinned ? isNotNull(file.pinnedAt) : isNull(file.pinnedAt);
};

const siteFilter = (site: string) => {
  const host = sql`substring(${file.urlKey} from ${SITE_OF_KEY})`;

  return sql`(${host} = ${site} or ${host} like ${`%.${likeLiteral(site)}`} escape '\\')`;
};

type ListingFilter = Pick<
  ListingQuery,
  "beforeMs" | "deleted" | "parentId" | "pinned" | "sinceMs" | "site"
>;

const filterOf = async (db: DbExecutor, accountId: string, query: ListingFilter) =>
  and(
    eq(file.accountId, accountId),
    query.deleted
      ? and(isNotNull(file.deletedAt), isNull(file.ownerId))
      : and(isNull(file.deletedAt), notContainer),
    await parentFilter(db, accountId, query.parentId),
    pinnedFilter(query.pinned),
    query.site === undefined ? undefined : siteFilter(query.site),
    query.sinceMs === undefined ? undefined : gte(file.savedAt, query.sinceMs),
    query.beforeMs === undefined ? undefined : lt(file.savedAt, query.beforeMs),
  );

const asListings = (rows: readonly StoredFile[]) => rows.map((row) => fileListing(row));

const selectStored = (db: DbExecutor) => db.select(STORED_FILE_COLUMNS).from(file);

const kindsOf = (query: ListingQuery) => query.kinds ?? FILE_KINDS;

const pageOf = <R extends ListingRow>(
  rows: readonly R[],
  query: ListingQuery,
  total: number,
  kindCounts: Record<FileKind, number>,
) => {
  const end = query.offset + query.limit;

  return {
    files: rows,
    kindCounts,
    next: end < total ? end : null,
    total,
  } satisfies ListingPage<R>;
};

const browsePage = async (
  db: DbExecutor,
  accountId: string,
  query: ListingQuery & { readonly order: { readonly by: keyof typeof BROWSE_ORDER } },
) => {
  const filter = await filterOf(db, accountId, query);

  const counted = await db
    .select({ files: count(), kind: file.kind })
    .from(file)
    .where(filter)
    .groupBy(file.kind);

  const kindCounts = emptyKindCounts();

  for (const { files, kind } of counted) {
    kindCounts[kind] = files;
  }

  const kinds = kindsOf(query);
  const total = kinds.reduce((sum, kind) => sum + kindCounts[kind], 0);

  const rows =
    query.offset >= total
      ? []
      : await selectStored(db)
          .where(
            and(filter, query.kinds === undefined ? undefined : inArray(file.kind, [...kinds])),
          )
          .orderBy(...BROWSE_ORDER[query.order.by])
          .limit(query.limit)
          .offset(query.offset);

  return pageOf(asListings(rows), query, total, kindCounts);
};

const rankedPage = async (
  db: DbExecutor,
  accountId: string,
  query: ListingQuery,
  rank: ReadonlyMap<string, number>,
) => {
  if (rank.size === 0) {
    return pageOf([], query, 0, emptyKindCounts());
  }

  const filter = await filterOf(db, accountId, query);
  const hits = await selectStored(db).where(and(filter, inArray(file.id, [...rank.keys()])));
  const kindCounts = emptyKindCounts();

  for (const hit of hits) {
    kindCounts[hit.fields.kind] += 1;
  }

  const kinds = new Set(kindsOf(query));
  const placeOf = (id: string) => rank.get(id) ?? rank.size;

  const ordered = hits
    .filter((hit) => kinds.has(hit.fields.kind))
    .toSorted(
      (a, b) =>
        Number(a.fields.pinnedAt === null) - Number(b.fields.pinnedAt === null) ||
        placeOf(a.id) - placeOf(b.id) ||
        b.fields.savedAt - a.fields.savedAt ||
        compareText(a.id, b.id),
    );

  const rows = ordered.slice(query.offset, query.offset + query.limit);

  return pageOf(asListings(rows), query, ordered.length, kindCounts);
};

export const listingFiles = async (db: DbExecutor, accountId: string, query: ListingQuery) =>
  query.order.by === "rank"
    ? await rankedPage(db, accountId, query, query.order.rank)
    : await browsePage(db, accountId, { ...query, order: query.order });

const MEANING_HITS = 50;

const withMeaning = (hits: SearchHits, near: readonly string[]) => {
  const rank = new Map(hits.rank);

  for (const id of near) {
    if (!rank.has(id)) {
      rank.set(id, rank.size);
    }
  }

  return { ...hits, rank } satisfies SearchHits;
};

export const relatedFiles = async (
  db: DbExecutor,
  accountId: string,
  id: string,
  limit: number,
) => {
  const near = await nearFile(db, accountId, id, limit);
  const place = new Map(near.map((at, index) => [at, index]));

  const rows =
    near.length === 0
      ? []
      : await selectStored(db).where(and(eq(file.accountId, accountId), anyOf(file.id, near)));

  const ordered = rows.toSorted(
    (a, b) => (place.get(a.id) ?? place.size) - (place.get(b.id) ?? place.size),
  );

  const listed = asListings(ordered);

  return { files: listed.map((row) => listedFile(row)) };
};

export const listingPage = async (
  db: DbExecutor,
  accountId: string,
  input: z.output<typeof listingPageInputSchema>,
) => {
  const filter = scopeFilter(input.scope);

  const lexical: SearchHits | null =
    input.words === undefined
      ? null
      : await searchHits(db, accountId, input.words, filter.deleted ? "deleted" : "live");

  const hits =
    lexical !== null && input.words !== undefined && input.meaning && !filter.deleted
      ? withMeaning(lexical, await nearWords(db, accountId, input.words, MEANING_HITS))
      : lexical;

  const page = await listingFiles(db, accountId, {
    ...filter,
    ...filterQuery(input.filter, Date.now()),
    kinds: input.kinds,
    limit: input.limit,
    offset: input.cursor,
    order: hits === null ? { by: input.sort } : { by: "rank", rank: hits.rank },
  });

  const passages = hits === null ? null : await hits.passages(page.files);

  return {
    cursor: page.next,
    files: page.files.map((row) =>
      listedFile(row, passages === null ? undefined : (passages.get(row.id) ?? row.title)),
    ),
    kindCounts: page.kindCounts,
    total: page.total,
  };
};

export const sweptFiles = async (
  db: DbExecutor,
  accountId: string,
  swept: z.output<typeof sweptSchema>,
) => {
  const rows = await db
    .select({ deletedAt: file.deletedAt, id: file.id })
    .from(file)
    .where(
      and(
        await filterOf(db, accountId, {
          ...scopeFilter(swept.scope),
          ...filterQuery(swept.filter, Date.now()),
        }),
        swept.kinds === undefined ? undefined : inArray(file.kind, [...swept.kinds]),
        swept.except.length === 0 ? undefined : not(anyOf(file.id, swept.except)),
      ),
    );

  return rows.map(({ deletedAt, id }) => ({ deleted: deletedAt !== null, id }));
};

export const listingScopes = async (db: DbExecutor, accountId: string) => {
  const tree = await liveTree(db, accountId);

  const byParent = await db
    .select({
      deleted:
        sql<number>`count(*) filter (where ${file.deletedAt} is not null and ${file.ownerId} is null)`.mapWith(
          Number,
        ),
      live: sql<number>`count(*) filter (where ${file.deletedAt} is null and ${notContainer})`.mapWith(
        Number,
      ),
      parentId: file.parentId,
    })
    .from(file)
    .where(eq(file.accountId, accountId))
    .groupBy(file.parentId);

  const direct = new Map<string, number>();
  let deleted = 0;
  let total = 0;

  for (const row of byParent) {
    deleted += row.deleted;
    total += row.live;

    if (row.parentId !== null && tree.has(row.parentId)) {
      direct.set(row.parentId, row.live);
    }
  }

  return {
    containers: tree.containers(direct),
    deleted,
    total,
  };
};

export const listingChildren = async (
  db: DbExecutor,
  accountId: string,
  parentId: string | null,
) => {
  const tree = await liveTree(db, accountId);

  const notes = await db
    .select({ id: file.id, kind: file.kind, parentId: file.parentId, title: CARD_TITLE })
    .from(file)
    .where(
      and(
        eq(file.accountId, accountId),
        isNull(file.deletedAt),
        eq(file.kind, "md"),
        isNull(file.ownerId),
      ),
    );

  const placed = notes.filter((row) => tree.liveParentOf(row.parentId, row.id) === parentId);

  return treeChildrenOf(placed);
};

const PLACE = { id: file.id, parentId: file.parentId, title: sql<string>`${file.card}->>'title'` };

export const listingTitles = async (db: DbExecutor, accountId: string) => ({
  folders: await db
    .select(PLACE)
    .from(file)
    .where(
      and(
        eq(file.accountId, accountId),
        isNull(file.deletedAt),
        inArray(file.kind, [...CONTAINER_KINDS]),
      ),
    ),
  targets: await db
    .select(PLACE)
    .from(file)
    .where(and(eq(file.accountId, accountId), isNull(file.deletedAt), notContainer))
    .orderBy(...BROWSE_ORDER.title),
});

/** Every reminder a live note holds, soonest first. */
export const listingReminders = async (db: DbExecutor, accountId: string) => {
  const rows = await db
    .select({ card: file.card, id: file.id })
    .from(file)
    .where(
      and(
        eq(file.accountId, accountId),
        isNull(file.deletedAt),
        sql`jsonb_array_length(coalesce(${file.card} -> 'reminders', '[]'::jsonb)) > 0`,
      ),
    );

  return {
    reminders: rows
      .flatMap(({ card, id }) =>
        (card.reminders ?? []).map((reminder) => ({
          ...reminder,
          fileId: id,
          title: card.title,
        })),
      )
      .toSorted((a, b) => compareText(a.at, b.at)),
  };
};

// The most files a view's relations bring in beside its rows, for their titles and rollups.
const RELATED_MAX = 2000;

const relatedIdsOf = (
  files: readonly ReturnType<typeof listedFile>[],
  relations: ReadonlySet<string>,
) => {
  const own = new Set(files.map(({ id }) => id));
  const wanted = new Set<string>();

  for (const listed of files) {
    for (const [key, value] of Object.entries(listed.fields.properties)) {
      if (relations.has(key.toLowerCase())) {
        for (const id of z.array(z.uuid()).safeParse(value).data ?? []) {
          if (!own.has(id) && wanted.size < RELATED_MAX) {
            wanted.add(id);
          }
        }
      }
    }
  }

  return [...wanted];
};

/**
 * The files a view looks over: a folder's own, or every live file for a smart folder; and the live
 * files their relations point at.
 */
export const viewRows = async (
  db: DbExecutor,
  accountId: string,
  source: { readonly kind: "all" } | { readonly kind: "folder"; readonly folderId: string },
) => {
  const page = await listingFiles(db, accountId, {
    ...scopeFilter(source.kind === "all" ? source : { kind: "parent", parentId: source.folderId }),
    limit: VIEW_ROWS_MAX,
    offset: 0,
    order: { by: "saved" },
  });

  const files = page.files.map((row) => listedFile(row));
  const defs = await propertyDefs(db, accountId);

  const relations = new Set(
    defs.flatMap((def) => (def.type === "relation" ? [def.name.toLowerCase()] : [])),
  );

  const ids = relations.size === 0 ? [] : relatedIdsOf(files, relations);

  const related =
    ids.length === 0
      ? []
      : await selectStored(db).where(
          and(eq(file.accountId, accountId), anyOf(file.id, ids), isNull(file.deletedAt)),
        );

  return {
    files,
    related: asListings(related).map((row) => listedFile(row)),
    truncated: page.next !== null,
  };
};
