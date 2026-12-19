import { randomBytes } from "node:crypto";

import { shownTitle } from "@repo/contract/files/file-name";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { file, fileBlob, publication } from "@repo/db/workspace-schema";
import { noteView } from "@repo/editor/headless/codec/file-view";
import { and, asc, eq, isNull } from "drizzle-orm";

import { readWorkspace } from "../workspace/workspace-listing.ts";
import { refuse } from "../workspace/workspace-refusal.ts";
import { readFile, readFileWhole } from "../workspace/workspace-rows.ts";
import type { StoredFile } from "../workspace/workspace-rows.ts";
import type { WriteScope } from "../workspace/workspace-store.ts";

// Folders nest; a walk this deep is a loop or a tree nobody reads on the web.
const DEPTH_MAX = 32;
const CHILDREN_MAX = 500;
const SLUG_BYTES = 16;

const mintSlug = () => randomBytes(SLUG_BYTES).toString("base64url");

const heldSlug = async (db: DbExecutor, accountId: string, fileId: string) => {
  const [row] = await db
    .select({ slug: publication.slug })
    .from(publication)
    .where(and(eq(publication.accountId, accountId), eq(publication.fileId, fileId)));

  return row?.slug ?? null;
};

export const publicationOf = async (db: DbExecutor, accountId: string, fileId: string) => ({
  slug: await heldSlug(db, accountId, fileId),
});

const publishable = (held: StoredFile | null) =>
  held !== null && held.fields.deletedAt === null && held.fields.ownerId === null;

/** Gives a file or folder a secret link anyone can read; publishing it again keeps the link. */
export const publishFile = async (scope: WriteScope, fileId: string) => {
  const held = await readFile(scope.tx, scope.accountId, fileId);

  if (!publishable(held)) {
    return refuse({ kind: "not-found" });
  }

  const kept = await heldSlug(scope.tx, scope.accountId, fileId);

  if (kept !== null) {
    return { slug: kept };
  }

  const slug = mintSlug();

  await scope.tx
    .insert(publication)
    .values({ accountId: scope.accountId, fileId, publishedAt: scope.now, slug });

  return { slug };
};

/** Takes the link down: it reads as not found from now on, and publishing again makes a new one. */
export const unpublishFile = async (scope: WriteScope, fileId: string) => {
  await scope.tx
    .delete(publication)
    .where(and(eq(publication.accountId, scope.accountId), eq(publication.fileId, fileId)));

  return { slug: null };
};

const rootOf = async (db: DbExecutor, slug: string) => {
  const [row] = await db
    .select({ accountId: publication.accountId, fileId: publication.fileId })
    .from(publication)
    .where(eq(publication.slug, slug));

  return row ?? null;
};

/** The path from the published root down to a file, or null when the file isn't under it. */
const pathUnder = async (db: DbExecutor, accountId: string, rootId: string, fileId: string) => {
  const path: StoredFile[] = [];
  let at: string | null = fileId;

  while (at !== null && path.length < DEPTH_MAX) {
    const held = await readFile(db, accountId, at);

    if (!publishable(held) || held === null) {
      return null;
    }

    path.unshift(held);

    if (held.id === rootId) {
      return path;
    }

    at = held.fields.parentId;
  }

  return null;
};

const childrenOf = async (db: DbExecutor, accountId: string, folderId: string) =>
  await db
    .select({ id: file.id, kind: file.kind, title: file.title })
    .from(file)
    .where(
      and(
        eq(file.accountId, accountId),
        eq(file.parentId, folderId),
        isNull(file.deletedAt),
        isNull(file.ownerId),
      ),
    )
    .orderBy(asc(file.title))
    .limit(CHILDREN_MAX);

/**
 * A published page as a reader sees it: the file's note as markdown, its folder's files when it
 * is a folder, and the folders above it up to the published one. Null when the link is down or
 * the file isn't under it.
 */
export const publishedPage = async (db: DbExecutor, slug: string, fileId: string | null) => {
  const root = await rootOf(db, slug);

  if (root === null) {
    return null;
  }

  const path = await pathUnder(db, root.accountId, root.fileId, fileId ?? root.fileId);
  const page = path?.at(-1);

  if (path === undefined || path === null || page === undefined) {
    return null;
  }

  const whole = await readFileWhole(db, root.accountId, page.id);
  const { fields } = page;

  return {
    children: fields.kind === "folder" ? await childrenOf(db, root.accountId, page.id) : [],
    id: page.id,
    kind: fields.kind,
    markdown: whole === null ? "" : noteView(whole.blocks, { title: () => null }).text,
    originalName: fields.originalName,
    originalSha: fields.originalSha,
    rootId: root.fileId,
    title: shownTitle(fields.title),
    trail: path.slice(0, -1).map((held) => ({ id: held.id, title: shownTitle(held.fields.title) })),
    url: fields.url,
  };
};

export type PublishedPage = NonNullable<Awaited<ReturnType<typeof publishedPage>>>;

/** The account a published link's blob may be read from, when a file under the link holds it. */
export const publishedBlobOwner = async (db: DbExecutor, slug: string, sha: string) => {
  const root = await rootOf(db, slug);

  if (root === null) {
    return null;
  }

  const holders = await db
    .select({ fileId: fileBlob.fileId })
    .from(fileBlob)
    .where(and(eq(fileBlob.accountId, root.accountId), eq(fileBlob.sha256, sha)))
    .limit(20);

  const originals = await db
    .select({ id: file.id })
    .from(file)
    .where(and(eq(file.accountId, root.accountId), eq(file.originalSha, sha)))
    .limit(20);

  for (const fileId of new Set([
    ...holders.map((row) => row.fileId),
    ...originals.map((row) => row.id),
  ])) {
    if ((await pathUnder(db, root.accountId, root.fileId, fileId)) !== null) {
      return root.accountId;
    }
  }

  return null;
};

/** For the site's published pages, which hold no session. */
export const readPublishedPage = async (slug: string, fileId: string | null) =>
  await readWorkspace(async (tx) => await publishedPage(tx, slug, fileId));
