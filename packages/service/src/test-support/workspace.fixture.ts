import { randomUUID } from "node:crypto";

import { deriveBody, deriveItem } from "@repo/contract/workspace/derive-item";
import type { BodyBlock } from "@repo/contract/workspace/derive-item";
import type { WorkspaceItemFields } from "@repo/contract/workspace/workspace-item";
import { user } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { blankItemFields } from "@repo/contract/workspace/item-makes";
import { file, item, itemBody, itemLink, itemSearch } from "@repo/db/workspace-schema";
import { createRouterClient } from "@orpc/server";

import type { WorkspacePrincipal } from "../workspace/workspace-principal.ts";
import { mintWorkspaceId } from "../workspace/workspace-ids.ts";
import type { JobKick } from "../workspace/workspace-store.ts";
import { bodyRowOf, itemRowOf, linkRowsOf, searchRowOf } from "../workspace/workspace-rows.ts";
import type { StoredItem } from "../workspace/workspace-rows.ts";
import { workspaceRouter } from "../rpc/workspace-router.ts";

export const makeAccount = async () => {
  const id = randomUUID();
  await db.insert(user).values({ email: `${id}@workspace.test`, id, name: "Workspace fixture" });

  return id;
};

export interface ItemSeed {
  readonly fields: WorkspaceItemFields;
  readonly blocks?: readonly BodyBlock[];
  readonly id?: string;
  readonly seq?: number;
  readonly updatedAt?: number;
}

export const seedItem = async (accountId: string, seed: ItemSeed) => {
  const { blocks = [], fields, id = randomUUID(), seq = 0, updatedAt = fields.savedAt } = seed;
  const body = deriveBody(blocks);
  const derived = deriveItem(fields, body.digest);

  const stored: StoredItem = {
    card: derived.card,
    fields,
    id,
    seq,
    updatedAt,
    urlKey: derived.urlKey,
  };

  const links = linkRowsOf(accountId, id, body.links);
  await db.transaction(async (tx) => {
    await tx.insert(item).values(itemRowOf(accountId, stored));
    await tx
      .insert(itemBody)
      .values(bodyRowOf(accountId, id, { blocks, digest: body.digest, version: 1 }));
    await tx
      .insert(itemSearch)
      .values(searchRowOf(accountId, id, { ...derived.search, body: body.text }));

    if (links.length > 0) {
      await tx.insert(itemLink).values(links);
    }
  });

  return stored;
};

export const seedFile = async (
  accountId: string,
  sha: string,
  {
    bytes = 10,
    mime = "image/png",
    touchedAt = 1,
  }: { readonly bytes?: number; readonly mime?: string; readonly touchedAt?: number } = {},
) => {
  await db.insert(file).values({
    accountId,
    bytes,
    createdAt: touchedAt,
    mime,
    pathname: `files/${accountId}/${sha}/${randomUUID()}`,
    sha256: sha,
    touchedAt,
  });
};

export const sessionPrincipal = (accountId: string) =>
  ({
    accountId,
    actor: { door: "page", kind: "session", sessionId: randomUUID() },
  }) satisfies WorkspacePrincipal;

export const workspaceAs = (principal: WorkspacePrincipal, kickJobs?: JobKick) =>
  createRouterClient(workspaceRouter, { context: { kickJobs, principal } });

export const personalWorkspace = async () => {
  const accountId = await makeAccount();

  return { accountId, workspace: workspaceAs(sessionPrincipal(accountId)) };
};

export interface FolderSeed {
  readonly name: string;
  readonly id?: string;
  readonly kind?: "folder" | "list" | "note";
  readonly parentId?: string | null;
  readonly deletedAt?: number | null;
  readonly savedAt?: number;
}

export const seedFolder = async (accountId: string, seed: FolderSeed) => {
  const {
    deletedAt = null,
    id = randomUUID(),
    kind = "folder",
    name,
    parentId = null,
    savedAt = 1,
  } = seed;

  await seedItem(accountId, {
    fields: { ...blankItemFields(savedAt), deletedAt, kind, parentId, title: name },
    id,
  });

  return id;
};

type FixtureWorkspace = ReturnType<typeof workspaceAs>;

export const createFolder = async (
  workspace: FixtureWorkspace,
  title: string,
  more: { readonly kind?: "folder" | "list"; readonly parentId?: string | null } = {},
) => {
  const id = mintWorkspaceId(Date.now());
  await workspace.items.create({
    blocks: [],
    id,
    kind: more.kind ?? "folder",
    parentId: more.parentId ?? null,
    savedAt: 1,
    title,
  });

  return id;
};
