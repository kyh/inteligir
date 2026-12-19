import type { SessionEnd } from "@repo/contract/rpc/call-outcome";
import { createContext, useContext, useEffect } from "react";

import type { pageData } from "./page-data.ts";
import type { SignedIn } from "#/lib/auth-client.ts";
import type { FrameStore } from "../frame-store.ts";

export type LeaveReason = "signed-out" | "deleted";

export type TabSession =
  | { readonly kind: "live" }
  | { readonly kind: "ended"; readonly why: SessionEnd }
  | { readonly kind: "left" };

export interface TabSessionStore {
  readonly get: () => TabSession;
  readonly subscribe: (heard: () => void) => () => void;
}

export interface PageWorkspace extends ReturnType<typeof pageData> {
  readonly account: SignedIn;
  readonly start: () => () => void;
  readonly session: TabSessionStore;
  readonly frame: FrameStore;
  readonly left: (reason: LeaveReason) => void;
}

const PageWorkspaceContext = createContext<PageWorkspace | null>(null);

export const usePageWorkspace = () => {
  const workspace = useContext(PageWorkspaceContext);

  if (workspace === null) {
    throw new Error("usePageWorkspace must be used inside PageWorkspaceProvider");
  }

  return workspace;
};

export const useWorkspaceQueries = () => usePageWorkspace().queries;

export const useWorkspaceWrites = () => usePageWorkspace().writes;

export const PageWorkspaceProvider = ({
  workspace,
  children,
}: {
  workspace: PageWorkspace;
  children: React.ReactNode;
}) => {
  useEffect(() => workspace.start(), [workspace]);

  return <PageWorkspaceContext value={workspace}>{children}</PageWorkspaceContext>;
};
