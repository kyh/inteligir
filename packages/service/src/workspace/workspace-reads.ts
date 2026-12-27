import { fileSummary } from "@repo/contract/workspace/file-listing";
import type { FileListing } from "@repo/contract/workspace/file-listing";
import type {
  fileReadSchema,
  fileSummarySchema,
  searchHitSchema,
} from "@repo/contract/workspace/workspace-wire";
import { compareText } from "@repo/contract/workspace/order-key";
import type {
  listInputSchema,
  readInputSchema,
  readVersionInputSchema,
  searchInputSchema,
} from "@repo/contract/rpc/workspace-contract";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { file, fileLink } from "@repo/db/workspace-schema";
import { viewPage } from "@repo/editor/headless/codec/file-view";
import { and, eq, exists, isNull, ne, or, sql } from "drizzle-orm";
import type { z } from "zod";

import { searchHits } from "../search/search-sql.ts";
import { listingFiles, listingScopes } from "./workspace-listing.ts";
import { readFileWhole } from "./workspace-rows.ts";
import { liveAttachmentsOf } from "./workspace-attachments.ts";
import { readVersion } from "./workspace-versions.ts";
import { savedViews } from "./workspace-views.ts";
import type { StoredFile } from "./workspace-rows.ts";

type FileSummary = z.infer<typeof fileSummarySchema>;

type SearchHit = z.infer<typeof searchHitSchema>;

type FileRead = z.infer<typeof fileReadSchema>;

const isoOf = (ms: number) => new Date(ms).toISOString();

const READ_PAGE_MAX_CHARS = 16_000;
const READ_LINKS_MAX = 50;

interface Linked {
  readonly id: string;
  readonly title: string;
  readonly titleSort: string;
  readonly deletedAt: number | null;
}

const LINKED_COLUMNS = {
  deletedAt: file.deletedAt,
  id: file.id,
  title: sql<string>`${file.card}->>'title'`,
  titleSort: file.titleSort,
};

const byTitle = (a: Linked, b: Linked) =>
  compareText(a.titleSort, b.titleSort) || compareText(a.id, b.id);

const shownLinks = (linked: readonly Linked[], self: string) =>
  linked
    .filter(({ deletedAt, id }) => deletedAt === null && id !== self)
    .toSorted(byTitle)
    .slice(0, READ_LINKS_MAX)
    .map(({ id, title }) => ({ id, title }));

const linkedFrom = async (db: DbExecutor, accountId: string, sourceId: string) =>
  await db
    .select(LINKED_COLUMNS)
    .from(file)
    .where(
      and(
        eq(file.accountId, accountId),
        exists(
          db
            .select({ held: sql`1` })
            .from(fileLink)
            .where(
              and(
                eq(fileLink.accountId, file.accountId),
                eq(fileLink.sourceId, sourceId),
                eq(fileLink.targetId, file.id),
              ),
            ),
        ),
      ),
    );

const linkingTo = async (db: DbExecutor, accountId: string, target: StoredFile) =>
  await db
    .select(LINKED_COLUMNS)
    .from(file)
    .where(
      and(
        eq(file.accountId, accountId),
        isNull(file.deletedAt),
        ne(file.id, target.id),
        exists(
          db
            .select({ held: sql`1` })
            .from(fileLink)
            .where(
              and(
                eq(fileLink.accountId, file.accountId),
                eq(fileLink.sourceId, file.id),
                or(
                  eq(fileLink.targetId, target.id),
                  target.urlKey === null ? undefined : eq(fileLink.targetKey, target.urlKey),
                ),
              ),
            ),
        ),
      ),
    );

const readingOf = (reading: StoredFile["fields"]["reading"]) => {
  switch (reading.state) {
    case "none": {
      return reading;
    }

    case "pending": {
      return {
        at: reading.at === null ? null : isoOf(reading.at),
        state: reading.state,
      } satisfies FileRead["fields"]["reading"];
    }

    case "read": {
      return {
        at: isoOf(reading.at),
        state: reading.state,
      } satisfies FileRead["fields"]["reading"];
    }

    case "failed": {
      return {
        at: reading.at === null ? null : isoOf(reading.at),
        error: reading.error,
        state: reading.state,
      } satisfies FileRead["fields"]["reading"];
    }

    default: {
      throw new Error(`unexpected ${String(reading satisfies never)}`);
    }
  }
};

const pageOf = (
  blocks: Parameters<typeof viewPage>[0],
  titles: ReadonlyMap<string, string>,
  { count, from }: { readonly count: number; readonly from: number },
) =>
  viewPage(
    blocks,
    { title: (id) => titles.get(id) ?? null },
    { count, from, maxChars: READ_PAGE_MAX_CHARS },
  );

/** A page of an earlier version's text, links titled as the note's own are now. */
export const readVersionView = async (
  db: DbExecutor,
  accountId: string,
  input: z.output<typeof readVersionInputSchema>,
) => {
  const blocks = await readVersion(db, accountId, input.id, input.savedAt);

  if (blocks === null) {
    return null;
  }

  const linked = await linkedFrom(db, accountId, input.id);
  const titles = new Map(linked.map(({ id, title }) => [id, title]));

  return { savedAt: input.savedAt, view: pageOf(blocks, titles, input) };
};

export const readFileView = async (
  db: DbExecutor,
  accountId: string,
  input: z.output<typeof readInputSchema>,
) => {
  const whole = await readFileWhole(db, accountId, input.id);

  if (whole === null) {
    return null;
  }

  const { blocks, file: stored } = whole;
  const out = await linkedFrom(db, accountId, input.id);
  const titles = new Map(out.map(({ id, title }) => [id, title]));

  const page = pageOf(blocks, titles, input);

  const into = await linkingTo(db, accountId, stored);
  const attachments = await liveAttachmentsOf(db, accountId, input.id);
  const { fields } = stored;
  const detailed = input.responseFormat === "detailed";

  const view: FileRead["view"] = {
    from: page.from,
    markdown: page.markdown,
    to: page.to,
    total: page.total,
  };

  if (detailed) {
    view.blockIds = blocks.slice(page.from, page.to).map(({ block }) => block.id);
  }

  return {
    attachments,
    fields: {
      aliases: detailed ? fields.aliases : undefined,
      author: fields.author,
      deletedAt: fields.deletedAt === null ? null : isoOf(fields.deletedAt),
      description: fields.description,
      parentId: fields.parentId,
      kind: fields.kind,
      ownerId: fields.ownerId,
      pinned: fields.pinnedAt !== null,
      properties: detailed ? fields.properties : undefined,
      published: fields.published,
      reading: readingOf(fields.reading),
      savedAt: isoOf(fields.savedAt),
      site: fields.site,
      title: stored.card.title,
      url: fields.url,
    },
    id: input.id,
    links: { in: shownLinks(into, input.id), out: shownLinks(out, input.id) },
    view,
  } satisfies FileRead | null;
};

const detailedSummary = (row: FileListing) =>
  ({
    ...fileSummary(row),
    preview: row.card.preview,
    site: row.fields.site,
  }) satisfies FileSummary;

const DAY_MS = 24 * 60 * 60 * 1000;

const dayOf = (iso: string | undefined) => (iso === undefined ? undefined : Date.parse(iso));

const dayAfter = (iso: string | undefined) =>
  iso === undefined ? undefined : Date.parse(iso) + DAY_MS;

export const listFiles = async (
  db: DbExecutor,
  accountId: string,
  input: z.output<typeof listInputSchema>,
) => {
  const page = await listingFiles(db, accountId, {
    beforeMs: dayAfter(input.savedBefore),
    deleted: input.deleted ?? false,
    parentId: input.parentId,
    kinds: input.kinds,
    limit: input.limit,
    offset: input.cursor,
    order: { by: input.sort },
    pinned: input.pinned,
    sinceMs: dayOf(input.savedAfter),
    site: input.site,
  });

  return {
    cursor: page.next,
    files: page.files.map((row) =>
      input.responseFormat === "detailed" ? detailedSummary(row) : fileSummary(row),
    ),
  };
};

const CONCISE_SNIPPET_CHARS = 160;

export const searchFiles = async (
  db: DbExecutor,
  accountId: string,
  input: z.output<typeof searchInputSchema>,
) => {
  const hits = await searchHits(db, accountId, input.query, "live");

  const page = await listingFiles(db, accountId, {
    beforeMs: dayAfter(input.savedBefore),
    deleted: false,
    parentId: input.parentId,
    kinds: input.kinds,
    limit: input.limit,
    offset: input.cursor,
    order: { by: "rank", rank: hits.rank },
    sinceMs: dayOf(input.savedAfter),
    site: input.site,
  });

  const passages = await hits.passages(page.files);

  return {
    cursor: page.next,
    hits: page.files.map((row) => {
      const snippet = passages.get(row.id) ?? row.title;

      return {
        id: row.id,
        kind: row.kind,
        savedAt: isoOf(row.savedAt),
        snippet:
          input.responseFormat === "concise" ? snippet.slice(0, CONCISE_SNIPPET_CHARS) : snippet,
        title: row.title,
        url: row.url,
      } satisfies SearchHit;
    }),
  };
};

export const workspaceOutline = async (db: DbExecutor, accountId: string) => {
  const { folders } = await listingScopes(db, accountId);
  const { views } = await savedViews(db, accountId);

  return { folders, views };
};
