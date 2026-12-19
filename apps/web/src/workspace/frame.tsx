import { viewContextOf } from "@repo/client/agent-send";
import { scopeTitle } from "@repo/client/workspace-labels";
import { listingView } from "@repo/client/listing-view";
import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import type { ListingFilter } from "@repo/contract/workspace/listing-filter";
import type { FileKind } from "@repo/contract/files/file-kind";
import type { View } from "@repo/contract/workspace/views";
import { Sidebar } from "@repo/ui/components/sidebar";
import { SidebarInset, SidebarProvider } from "@repo/ui/components/sidebar-core";
import type { SidebarActions } from "@repo/ui/components/sidebar-core";
import { platformShortcutModifier } from "@repo/ui/lib/hotkey-spelling";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { useStore } from "zustand";

import { useWorkspaceQueries, usePageWorkspace } from "./cloud/workspace-context.tsx";
import { bindingFor, useWindowShortcuts } from "./shortcuts.ts";
import { FileView } from "./file/file-view.tsx";
import { useLeaveFile } from "./file/use-leave-file.ts";
import { useWindowCapture } from "./workspace/capture/window-capture.ts";
import { useWorkspaceCommands } from "./workspace/workspace-commands-context.tsx";
import { createWorkspaceSelection, selectedIn } from "./workspace/workspace-selection.ts";
import { WorkspaceView } from "./workspace/workspace-view.tsx";
import { ViewPage } from "./views/view-page.tsx";
import { listingQuery, listingStanding } from "./workspace/listing.ts";
import { CommandPalette } from "./palette/command-palette.tsx";
import { Panel } from "./panel/panel.tsx";
import { usePref, windowLayout } from "./prefs.ts";
import { Rail } from "./sidebar/rail.tsx";

const NOTHING_LISTED = { files: [], total: 0 };

interface FrameMainProps {
  readonly view: View | null;
  readonly title: string;
  readonly openFile: string | null;
  readonly workspace: ReactElement;
}

// a folder's view is titled by its folder, a smart folder by its own name
const titleOfView = (view: View, folders: readonly { id: string; title: string }[]) =>
  view.source.kind === "folder"
    ? scopeTitle({ kind: "parent", parentId: view.source.folderId }, folders, view.name)
    : view.name;

const FrameMain = ({ view, title, openFile, workspace }: FrameMainProps) => {
  if (openFile !== null) {
    return <FileView fileId={openFile} />;
  }

  return view === null ? workspace : <ViewPage view={view} title={title} />;
};

export interface FrameProps {
  readonly scope: WorkspaceScope;
  readonly kind: FileKind | null;
  readonly words: string | null;
  readonly filter: ListingFilter;
  readonly openFile: string | null;
  readonly view: string | null;
  readonly covered: boolean;
}

export const Frame = ({
  scope,
  kind,
  words,
  filter,
  openFile,
  view: viewId,
  covered,
}: FrameProps) => {
  const { frame } = usePageWorkspace();
  const queries = useWorkspaceQueries();
  const commands = useWorkspaceCommands();
  const modifier = platformShortcutModifier();
  const [sort, setSort] = usePref(windowLayout, "workspaceSort");
  const [panelOpen, setPanelOpen] = usePref(windowLayout, "panelOpen");
  const [panelWidth, setPanelWidth] = usePref(windowLayout, "panelWidth");
  const [railOpen, setRailOpen] = usePref(windowLayout, "railOpen");
  const [railWidth, setRailWidth] = usePref(windowLayout, "railWidth");
  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [selection] = useState(createWorkspaceSelection);
  useLeaveFile();
  const railRef = useRef<SidebarActions | null>(null);

  const scopes = useQuery(queries.scopes()).data;
  const folders = scopes?.containers ?? [];
  const scopeName = scopeTitle(scope, folders, "All files");
  const shownView = scopes?.views.find((each) => each.id === viewId) ?? null;
  const viewTitle = shownView === null ? scopeName : titleOfView(shownView, folders);

  const listing = useInfiniteQuery(
    queries.listing(listingQuery({ filter, kind, scope, sort, words })),
  );

  const view = listingView(listing.data?.pages ?? []);

  const scopeKey = JSON.stringify({ filter, scope, words });
  const [listedScope, setListedScope] = useState(scopeKey);

  if (!listing.isPlaceholderData && listedScope !== scopeKey) {
    setListedScope(scopeKey);
  }

  const standing = listingStanding(
    {
      data: view,
      error: listing.error,
      fetchStatus: listing.fetchStatus,
      isPlaceholderData: listing.isPlaceholderData,
    },
    listedScope === scopeKey,
  );

  const selected = useStore(selection.store, (state) => state.selected);
  const picked = selectedIn(selected, view ?? NOTHING_LISTED);

  const selectionKey = JSON.stringify({ filter, kind, scope, words });
  const selectedUnder = useRef(selectionKey);
  useEffect(() => {
    if (selectedUnder.current !== selectionKey) {
      selectedUnder.current = selectionKey;
      selection.apply({ kind: "clear" });
    }
  }, [selectionKey, selection]);

  const shownKey = JSON.stringify({ covered, filter, kind, openFile, scope, words });
  const railShownAt = useRef(shownKey);
  useEffect(() => {
    if (railShownAt.current !== shownKey) {
      railShownAt.current = shownKey;
      railRef.current?.dismiss();
    }
  }, [shownKey]);

  const spent =
    selected.kind === "scope" && view !== undefined && view.total <= selected.except.size;

  useEffect(() => {
    if (spent) {
      selection.apply({ kind: "clear" });
    }
  }, [spent, selection]);

  useWindowShortcuts({ enabled: !covered, modifier }, (action) => {
    switch (action) {
      case "open-agent": {
        commands.askAgent();
        break;
      }

      case "open-palette": {
        commands.openPalette();
        break;
      }

      case "open-settings": {
        commands.openSettings();
        break;
      }

      case "toggle-panel": {
        frame.togglePanel();
        break;
      }

      case "toggle-rail": {
        railRef.current?.toggle();
        break;
      }

      default: {
        throw new Error(`unexpected ${String(action satisfies never)}`);
      }
    }
  });

  const { catcherRef, dropInto } = useWindowCapture({
    enabled: !covered,
    into: () => (scope.kind === "parent" ? scopeName : "your workspace"),
    modifier,
    onCapture: commands.save,
  });

  const viewContext = () => {
    const own = standing.kind === "answered" && standing.from === "own";
    const told = own ? picked : selectedIn(selected, NOTHING_LISTED);

    return viewContextOf({
      kind,
      openFile,
      scope,
      selected: { count: told.count, ids: told.rows.map((row) => row.id) },
    });
  };

  const panelItem = openFile ?? (picked.count === 1 ? (picked.rows[0]?.id ?? null) : null);

  return (
    <>
      <div className="h-dvh" inert={covered}>
        <SidebarProvider
          className="h-full"
          open={railOpen}
          onOpenChange={setRailOpen}
          actionsRef={railRef}
          shortcut={bindingFor("toggle-rail", modifier)}
          defaultWidth={`${String(railWidth)}px`}
          onWidthCommitted={setRailWidth}
        >
          <Sidebar variant="floating" label="Sidebar" className="h-full print:hidden">
            <Rail scope={scope} openFile={openFile} />
          </Sidebar>
          <SidebarInset className="relative bg-background">
            <SidebarProvider
              className="h-full min-h-0 flex-1"
              open={panelOpen}
              onOpenChange={setPanelOpen}
              actionsRef={frame.panel}
              shortcut={bindingFor("toggle-panel", modifier)}
              defaultWidth={`${String(panelWidth)}px`}
              onWidthCommitted={setPanelWidth}
            >
              <SidebarInset className="relative bg-background">
                <FrameMain
                  view={shownView}
                  title={viewTitle}
                  openFile={openFile}
                  workspace={
                    <WorkspaceView
                      scope={scope}
                      title={scopeName}
                      listing={{
                        more: () => {
                          if (listing.hasNextPage && !listing.isFetchingNextPage) {
                            void listing.fetchNextPage();
                          }
                        },
                        standing,
                      }}
                      kind={kind}
                      words={words}
                      filter={filter}
                      sort={sort}
                      onSortChange={setSort}
                      selection={selection}
                    />
                  }
                />
                {dropInto === null ? null : (
                  <div
                    aria-live="polite"
                    className="pointer-events-none absolute inset-3 z-20 flex items-center justify-center rounded-xl border-2 border-dashed border-primary/50 bg-background/80 text-title font-semibold text-foreground"
                  >
                    Drop to save to {dropInto}
                  </div>
                )}
              </SidebarInset>
              <Sidebar side="right" label="Panel" className="h-full print:hidden">
                <Panel fileId={panelItem} viewContext={viewContext} />
              </Sidebar>
            </SidebarProvider>
          </SidebarInset>
        </SidebarProvider>
      </div>
      <CommandPalette />
      <textarea
        ref={catcherRef}
        aria-hidden
        tabIndex={-1}
        className="pointer-events-none fixed -top-full left-0 size-px opacity-0"
      />
    </>
  );
};
