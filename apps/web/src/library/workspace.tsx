import { viewContextOf } from "@repo/client/agent-send";
import { scopeTitle } from "@repo/client/library-labels";
import { listingView } from "@repo/client/listing-view";
import type { LibraryScope } from "@repo/contract/library-scope";
import type { ListingFilter } from "@repo/contract/library/listing-filter";
import type { OpenNote } from "@repo/editor/item/item-editor";
import type { ItemKind } from "@repo/contract/items/item-kind";
import { Sidebar } from "@repo/ui/components/sidebar";
import { SidebarInset, SidebarProvider } from "@repo/ui/components/sidebar-core";
import type { SidebarActions } from "@repo/ui/components/sidebar-core";
import { platformShortcutModifier } from "@repo/ui/lib/hotkey-spelling";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { useStore } from "zustand";

import { useLibraryQueries, usePageLibrary } from "./cloud/library-context.tsx";
import { cellStanding } from "./cloud/cell-standing.ts";
import { bindingFor, useWindowShortcuts } from "./shortcuts.ts";
import { ItemView } from "./item/item-view.tsx";
import { useLeaveItem } from "./item/use-leave-item.ts";
import { useWindowCapture } from "./library/capture/window-capture.ts";
import { useLibraryCommands } from "./library/library-commands-context.tsx";
import { createLibrarySelection, selectedIn } from "./library/library-selection.ts";
import { LibraryView } from "./library/library-view.tsx";
import { ListSplit } from "./item/list-split.tsx";
import type { ListingPlaceholder } from "./library/library-view.tsx";
import { listingQuery } from "./library/listing.ts";
import type { ListedItem } from "./cloud/library-queries.ts";
import { CommandPalette } from "./palette/command-palette.tsx";
import { Panel } from "./panel/panel.tsx";
import { usePref, windowLayout } from "./prefs.ts";
import { Rail } from "./sidebar/rail.tsx";

const NOTHING_LISTED = { items: [], total: 0 };

const listIdOf = (
  scope: LibraryScope,
  containers: readonly { readonly id: string; readonly kind: "folder" | "list" }[],
) =>
  scope.kind === "parent" &&
  containers.some((held) => held.id === scope.parentId && held.kind === "list")
    ? scope.parentId
    : null;

interface WorkspaceMainProps {
  readonly listId: string | null;
  readonly openItem: string | null;
  readonly view: { readonly items: readonly ListedItem[]; readonly total: number } | undefined;
  readonly placeholder: ListingPlaceholder;
  readonly onNote: (note: OpenNote | null) => void;
  readonly library: ReactElement;
}

const WorkspaceMain = ({
  listId,
  openItem,
  view,
  placeholder,
  onNote,
  library,
}: WorkspaceMainProps) => {
  if (listId !== null) {
    return (
      <ListSplit
        listId={listId}
        rows={placeholder === "other-scope" ? [] : (view?.items ?? [])}
        total={placeholder === "other-scope" ? null : (view?.total ?? null)}
        openItem={openItem}
        onNote={onNote}
      />
    );
  }

  return openItem === null ? library : <ItemView itemId={openItem} onNote={onNote} />;
};

export interface WorkspaceProps {
  readonly scope: LibraryScope;
  readonly kind: ItemKind | null;
  readonly words: string | null;
  readonly filter: ListingFilter;
  readonly openItem: string | null;
  readonly covered: boolean;
}

export const Workspace = ({ scope, kind, words, filter, openItem, covered }: WorkspaceProps) => {
  const { workspace } = usePageLibrary();
  const queries = useLibraryQueries();
  const commands = useLibraryCommands();
  const modifier = platformShortcutModifier();
  const [sort, setSort] = usePref(windowLayout, "librarySort");
  const [panelOpen, setPanelOpen] = usePref(windowLayout, "panelOpen");
  const [panelWidth, setPanelWidth] = usePref(windowLayout, "panelWidth");
  const [railOpen, setRailOpen] = usePref(windowLayout, "railOpen");
  const [railWidth, setRailWidth] = usePref(windowLayout, "railWidth");
  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [selection] = useState(createLibrarySelection);
  const noteRef = useRef<OpenNote | null>(null);
  useLeaveItem(noteRef);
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

  let placeholder: ListingPlaceholder = null;

  if (listing.isPlaceholderData) {
    placeholder = listedScope === scopeKey ? "same-scope" : "other-scope";
  }

  const selected = useStore(selection.store, (state) => state.selected);
  const picked = selectedIn(selected, view ?? NOTHING_LISTED);

  const selectedUnder = useRef(scopeKey);
  useEffect(() => {
    if (selectedUnder.current !== scopeKey) {
      selectedUnder.current = scopeKey;
      selection.apply({ kind: "clear" });
    }
  }, [scopeKey, selection]);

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
        workspace.togglePanel();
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
    into: () => (scope.kind === "parent" ? scopeName : "your inbox"),
    modifier,
    onCapture: commands.save,
  });

  const viewContext = () => {
    const told = placeholder === null ? picked : selectedIn(selected, NOTHING_LISTED);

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
              actionsRef={workspace.panel}
              shortcut={bindingFor("toggle-panel", modifier)}
              defaultWidth={`${String(panelWidth)}px`}
              onWidthCommitted={setPanelWidth}
            >
              <SidebarInset className="relative bg-background">
                <WorkspaceMain
                  listId={listId}
                  openItem={openItem}
                  view={view}
                  placeholder={placeholder}
                  onNote={(opened) => {
                    noteRef.current = opened;
                  }}
                  library={
                    <LibraryView
                      scope={scope}
                      title={scopeName}
                      listing={{
                        more: () => {
                          if (listing.hasNextPage && !listing.isFetchingNextPage) {
                            void listing.fetchNextPage();
                          }
                        },
                        placeholder,
                        standing: cellStanding({
                          data: view,
                          error: listing.error,
                          fetchStatus: listing.fetchStatus,
                        }),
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
                <Panel
                  itemId={panelItem}
                  viewContext={viewContext}
                  flushOpen={async () => {
                    await noteRef.current?.holds();
                  }}
                />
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
