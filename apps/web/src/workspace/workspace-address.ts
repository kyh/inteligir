import { isItemKind } from "@repo/contract/items/item-kind";
import type { ItemKind } from "@repo/contract/items/item-kind";
import { WORKSPACE_PAGE_PATH } from "@repo/contract/workspace-page";
import { workspaceScopeSchema, listedScope } from "@repo/contract/workspace-scope";
import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import type { SavedView } from "@repo/contract/workspace/saved-views";
import { SAVED_WITHIN, siteSchema } from "@repo/contract/workspace/listing-filter";
import type { ListingFilter } from "@repo/contract/workspace/listing-filter";
import { z } from "zod";

const SETTINGS_PATH = `${WORKSPACE_PAGE_PATH}/settings`;

export interface WorkspaceAddress {
  readonly scope: WorkspaceScope;
  readonly kind: ItemKind | null;
  readonly openItem: string | null;
  readonly find: string | null;
  readonly words: string | null;
  readonly filter: ListingFilter;
  readonly settings: boolean;
}

const itemId = z.uuid();

const EVERY_ITEM: WorkspaceScope = { kind: "all" };

const namedScope = (named: string | null, parentId: string | null) => {
  if (parentId !== null && parentId !== "") {
    return { parentId, kind: "parent" };
  }

  return { kind: named };
};

const scopeOf = (search: URLSearchParams) => {
  const named = search.get("scope");
  const parentId = search.get("folder");
  const given = [named, parentId].filter((value) => value !== null && value !== "");

  if (given.length !== 1) {
    return EVERY_ITEM;
  }

  const scope = workspaceScopeSchema.safeParse(namedScope(named, parentId));

  return scope.success ? scope.data : EVERY_ITEM;
};

const savedWithinOf = (value: string | null) => SAVED_WITHIN.find((within) => within === value);

const filterOf = (search: URLSearchParams) => {
  const filter: ListingFilter = {};
  const savedWithin = savedWithinOf(search.get("saved"));
  const site = siteSchema.safeParse(search.get("site"));

  if (savedWithin !== undefined) {
    filter.savedWithin = savedWithin;
  }

  if (site.success) {
    filter.site = site.data;
  }

  return filter;
};

export const parseWorkspaceAddress = (pathname: string, search: URLSearchParams) => {
  const kind = search.get("kind");
  const item = search.get("item");
  const find = search.get("find");
  const words = search.get("q")?.trim() ?? "";

  return {
    filter: filterOf(search),
    find: find === "" ? null : find,
    kind: kind !== null && isItemKind(kind) ? kind : null,
    openItem: itemId.safeParse(item).success ? item : null,
    scope: scopeOf(search),
    settings: pathname === SETTINGS_PATH,
    words: words === "" ? null : words,
  } satisfies WorkspaceAddress;
};

const scopeParams = (scope: WorkspaceScope) => {
  switch (scope.kind) {
    case "all": {
      return [];
    }

    case "parent": {
      return [["folder", scope.parentId]];
    }

    case "deleted": {
      return [["scope", scope.kind]];
    }

    default: {
      throw new Error(`unexpected ${String(scope satisfies never)}`);
    }
  }
};

export const scopeAddress = (scope: WorkspaceScope) =>
  ({
    filter: {},
    find: null,
    kind: null,
    openItem: null,
    scope,
    settings: false,
    words: null,
  }) satisfies WorkspaceAddress;

export const viewAddress = (view: SavedView) =>
  ({
    ...scopeAddress(view.scope),
    filter: view.filter ?? {},
    kind: view.kinds?.[0] ?? null,
    words: view.words ?? null,
  }) satisfies WorkspaceAddress;

export const workspaceHref = (address: WorkspaceAddress) => {
  const search = new URLSearchParams(scopeParams(address.scope));

  if (address.kind !== null) {
    search.set("kind", address.kind);
  }

  if (address.words !== null) {
    search.set("q", address.words);
  }

  if (address.filter.savedWithin !== undefined) {
    search.set("saved", address.filter.savedWithin);
  }

  if (address.filter.site !== undefined) {
    search.set("site", address.filter.site);
  }

  if (address.openItem !== null) {
    search.set("item", address.openItem);
  }

  if (address.find !== null) {
    search.set("find", address.find);
  }

  const query = search.toString();
  const path = address.settings ? SETTINGS_PATH : WORKSPACE_PAGE_PATH;

  return query === "" ? path : `${path}?${query}`;
};

export const shownScope = (
  addressed: WorkspaceScope,
  listed: { readonly containers: readonly { readonly id: string }[] } | undefined,
) => (listed === undefined ? addressed : listedScope(addressed, listed.containers));

export const isViewAt = (view: SavedView, address: WorkspaceAddress) =>
  address.openItem === null &&
  workspaceHref(viewAddress(view)) === workspaceHref({ ...address, find: null });
