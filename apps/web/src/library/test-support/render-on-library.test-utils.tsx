import { QueryClientProvider } from "@tanstack/react-query";
import { render, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { vi } from "vitest";

import { PageLibraryProvider } from "../cloud/library-context.tsx";
import type { PageLibrary } from "../cloud/library-context.tsx";
import { createPageQueryClient } from "../cloud/v1.ts";
import { LibraryCommandsContext } from "../library/library-commands-context.tsx";
import type { LibraryCommands } from "../library/library-commands.ts";

export const spyCommands = () =>
  ({
    askAgent: vi.fn<LibraryCommands["askAgent"]>(),
    askSaveLink: vi.fn<LibraryCommands["askSaveLink"]>(),
    addSiteRule: vi.fn<LibraryCommands["addSiteRule"]>(),
    addTagRule: vi.fn<LibraryCommands["addTagRule"]>(),
    askSite: vi.fn<LibraryCommands["askSite"]>(),
    deleteTag: vi.fn<LibraryCommands["deleteTag"]>(),
    inbox: vi.fn<LibraryCommands["inbox"]>(),
    mergeTag: vi.fn<LibraryCommands["mergeTag"]>(),
    removeRule: vi.fn<LibraryCommands["removeRule"]>(),
    renameTag: vi.fn<LibraryCommands["renameTag"]>(),
    showFilter: vi.fn<LibraryCommands["showFilter"]>(),
    closeItem: vi.fn<LibraryCommands["closeItem"]>(),
    deleteFolder: vi.fn<LibraryCommands["deleteFolder"]>(),
    emptyDeleted: vi.fn<LibraryCommands["emptyDeleted"]>(),
    move: vi.fn<LibraryCommands["move"]>(),
    newFolder: vi.fn<LibraryCommands["newFolder"]>(),
    newList: vi.fn<LibraryCommands["newList"]>(),
    newNote: vi.fn<LibraryCommands["newNote"]>(),
    newNoteIn: vi.fn<LibraryCommands["newNoteIn"]>(),
    openItem: vi.fn<LibraryCommands["openItem"]>(),
    openPalette: vi.fn<LibraryCommands["openPalette"]>(),
    openSettings: vi.fn<LibraryCommands["openSettings"]>(),
    pin: vi.fn<LibraryCommands["pin"]>(),
    purge: vi.fn<LibraryCommands["purge"]>(),
    refresh: vi.fn<LibraryCommands["refresh"]>(),
    remove: vi.fn<LibraryCommands["remove"]>(),
    removeView: vi.fn<LibraryCommands["removeView"]>(),
    renameFolder: vi.fn<LibraryCommands["renameFolder"]>(),
    restore: vi.fn<LibraryCommands["restore"]>(),
    save: vi.fn<LibraryCommands["save"]>(),
    saveLink: vi.fn<LibraryCommands["saveLink"]>(),
    saveView: vi.fn<LibraryCommands["saveView"]>(),
    showKind: vi.fn<LibraryCommands["showKind"]>(),
    showScope: vi.fn<LibraryCommands["showScope"]>(),
    showView: vi.fn<LibraryCommands["showView"]>(),
    showWords: vi.fn<LibraryCommands["showWords"]>(),
    startTidy: vi.fn<LibraryCommands["startTidy"]>(),
    tag: vi.fn<LibraryCommands["tag"]>(),
  }) satisfies LibraryCommands;

const onLibrary = (library: PageLibrary, commands: LibraryCommands = spyCommands()) => {
  const queryClient = createPageQueryClient();

  const OnLibrary = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <PageLibraryProvider library={library}>
        <LibraryCommandsContext value={commands}>{children}</LibraryCommandsContext>
      </PageLibraryProvider>
    </QueryClientProvider>
  );

  return OnLibrary;
};

export const renderOnLibrary = (ui: ReactNode, library: PageLibrary, commands?: LibraryCommands) =>
  render(ui, { wrapper: onLibrary(library, commands) });

export const renderHookOnLibrary = <T,>(hook: () => T, library: PageLibrary) =>
  renderHook(hook, { wrapper: onLibrary(library) });
