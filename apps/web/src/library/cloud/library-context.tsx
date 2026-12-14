import type { SessionEnd } from "@repo/contract/rpc/call-outcome";
import { createContext, useContext, useEffect } from "react";

import type { pageData } from "./page-data.ts";
import type { SignedIn } from "#/lib/auth-client.ts";
import type { WorkspaceStore } from "../workspace-store.ts";

export type LeaveReason = "signed-out" | "deleted";

export type TabSession =
  | { readonly kind: "live" }
  | { readonly kind: "ended"; readonly why: SessionEnd }
  | { readonly kind: "left" };

export interface TabSessionStore {
  readonly get: () => TabSession;
  readonly subscribe: (heard: () => void) => () => void;
}

export interface PageLibrary extends ReturnType<typeof pageData> {
  readonly account: SignedIn;
  readonly start: () => () => void;
  readonly session: TabSessionStore;
  readonly workspace: WorkspaceStore;
  readonly left: (reason: LeaveReason) => void;
}

const PageLibraryContext = createContext<PageLibrary | null>(null);

export const usePageLibrary = () => {
  const library = useContext(PageLibraryContext);

  if (library === null) {
    throw new Error("usePageLibrary must be used inside PageLibraryProvider");
  }

  return library;
};

export const useLibraryQueries = () => usePageLibrary().queries;

export const useLibraryWrites = () => usePageLibrary().writes;

export const PageLibraryProvider = ({
  library,
  children,
}: {
  library: PageLibrary;
  children: React.ReactNode;
}) => {
  useEffect(() => library.start(), [library]);

  return <PageLibraryContext value={library}>{children}</PageLibraryContext>;
};
