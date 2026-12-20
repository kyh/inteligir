import { isFileKind } from "@repo/contract/files/file-kind";
import type { FileKind } from "@repo/contract/files/file-kind";
import { WORKSPACE_PAGE_PATH } from "@repo/contract/workspace-page";
import { workspaceScopeSchema, listedScope } from "@repo/contract/workspace-scope";
import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import type { View } from "@repo/contract/workspace/views";
import { SAVED_WITHIN, siteSchema } from "@repo/contract/workspace/listing-filter";
import type { ListingFilter } from "@repo/contract/workspace/listing-filter";
import { z } from "zod";

const SETTINGS_PATH = `${WORKSPACE_PAGE_PATH}/settings`;

export interface WorkspaceAddress {
  readonly scope: WorkspaceScope;
  readonly kind: FileKind | null;
  readonly openFile: string | null;
  readonly find: string | null;
  readonly words: string | null;
  readonly filter: ListingFilter;
  readonly settings: boolean;
  // The view drawn over the scope's files: a folder's tab or a smart folder.
  readonly view: string | null;
}

const fileId = z.uuid();

const EVERY_FILE: WorkspaceScope = { kind: "all" };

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
    return EVERY_FILE;
  }

  const scope = workspaceScopeSchema.safeParse(namedScope(named, parentId));

  return scope.success ? scope.data : EVERY_FILE;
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
  const file = search.get("file");
  const find = search.get("find");
  const words = search.get("q")?.trim() ?? "";
  const view = search.get("view");

  return {
    filter: filterOf(search),
    find: find === "" ? null : find,
    kind: kind !== null && isFileKind(kind) ? kind : null,
    openFile: fileId.safeParse(file).success ? file : null,
    scope: scopeOf(search),
    settings: pathname === SETTINGS_PATH,
    view: fileId.safeParse(view).success ? view : null,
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
    openFile: null,
    scope,
    settings: false,
    view: null,
    words: null,
  }) satisfies WorkspaceAddress;

export const viewAddress = (view: View) =>
  ({
    ...scopeAddress(
      view.source.kind === "all" ? view.source : { kind: "parent", parentId: view.source.folderId },
    ),
    view: view.id,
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

  if (address.view !== null) {
    search.set("view", address.view);
  }

  if (address.openFile !== null) {
    search.set("file", address.openFile);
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

export const isViewAt = (view: View, address: WorkspaceAddress) =>
  address.openFile === null && address.view === view.id;
