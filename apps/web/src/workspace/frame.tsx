import { viewContextOf } from "@repo/client/agent-send";
import { scopeTitle } from "@repo/client/workspace-labels";
import { listingView } from "@repo/client/listing-view";
import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import type { ListingFilter } from "@repo/contract/workspace/listing-filter";
import type { ItemKind } from "@repo/contract/items/item-kind";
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
import { ItemView } from "./item/item-view.tsx";
import { useLeaveItem } from "./item/use-leave-item.ts";
import { useWindowCapture } from "./workspace/capture/window-capture.ts";
import { useWorkspaceCommands } from "./workspace/workspace-commands-context.tsx";
import { createWorkspaceSelection, selectedIn } from "./workspace/workspace-selection.ts";
import { WorkspaceView } from "./workspace/workspace-view.tsx";
import { ListSplit } from "./item/list-split.tsx";
import { listingQuery, listingStanding } from "./workspace/listing.ts";
import type { ListingStanding } from "./workspace/listing.ts";
import { CommandPalette } from "./palette/command-palette.tsx";
import { Panel } from "./panel/panel.tsx";
import { usePref, windowLayout } from "./prefs.ts";
import { Rail } from "./sidebar/rail.tsx";

const NOTHING_LISTED = { items: [], total: 0 };

const listIdOf = (
  scope: WorkspaceScope,
  containers: readonly { readonly id: string; readonly kind: "folder" | "list" }[],
) =>
  scope.kind === "parent" &&
  containers.some((held) => held.id === scope.parentId && held.kind === "list")
    ? scope.parentId
    : null;

interface FrameMainProps {
  readonly listId: string | null;
  readonly openItem: string | null;
  readonly listing: ListingStanding;
  readonly workspace: ReactElement;
}

const FrameMain = ({ listId, openItem, listing, workspace }: FrameMainProps) => {
  if (listId !== null) {
    return <ListSplit listId={listId} listing={listing} openItem={openItem} />;
  }

  return openItem === null ? workspace : <ItemView itemId={openItem} />;
};

export interface FrameProps {
  readonly scope: WorkspaceScope;
  readonly kind: ItemKind | null;
  readonly words: string | null;
  readonly filter: ListingFilter;
  readonly openItem: string | null;
  readonly covered: boolean;
}

export const Frame = ({ scope, kind, words, filter, openItem, covered }: FrameProps) => {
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
  useLeaveItem();
  const railRef = useRef<SidebarActions | null>(null);

  const folders = useQuery(queries.scopes()).data?.containers ?? [];
  const scopeName = scopeTitle(scope, folders, "All items");
  const listId = listIdOf(scope, folders);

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

  const shownKey = JSON.stringify({ covered, filter, kind, openItem, scope, words });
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
      openItem,
      scope,
      selected: { count: told.count, ids: told.rows.map((row) => row.id) },
    });
  };

  const panelItem = openItem ?? (picked.count === 1 ? (picked.rows[0]?.id ?? null) : null);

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
            <Rail scope={scope} openItem={openItem} />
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
                  listId={listId}
                  openItem={openItem}
                  listing={standing}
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
                <Panel itemId={panelItem} viewContext={viewContext} />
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
