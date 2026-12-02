import { ConfirmDialogHost } from "@repo/ui/components/confirm-dialog";
import { Toaster } from "@repo/ui/components/sonner";
import { TooltipProvider } from "@repo/ui/components/tooltip";
import { MotionPolicy } from "@repo/ui/lib/motion-policy";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { use, useState, useSyncExternalStore } from "react";

import { ThemeProvider } from "#/components/theme-provider.tsx";

import { PageLibraryProvider, useLibraryQueries } from "./cloud/library-context.tsx";
import { PausedWrites } from "./cloud/needs-connection.tsx";
import { OpenFailedPage } from "./cloud/open-failed-page.tsx";
import { DesktopUpdateBanner } from "./desktop-update-banner.tsx";
import { useExportUnloadAsk } from "./export/export-run.ts";
import { useImportUnloadAsk } from "./import/import-run.ts";
import { installPageEditorHost } from "./item/page-editor-host.ts";
import { AskDialogHost } from "./library/ask-dialog-host.tsx";
import { LibraryCommandsProvider } from "./library/library-commands-context.tsx";
import { shownScope } from "./library-address.ts";
import { libraryGoes, useLibraryAddress } from "./library-history.ts";
import { pageTab } from "./library-tab.ts";
import type { TabOpening } from "./library-tab.ts";
import { SettingsPage } from "./settings/settings-page.tsx";
import { Workspace } from "./workspace.tsx";

const TOO_OLD =
  "This browser is too old to open your library. Update it, or open the library in another browser.";

const WorkspaceLayout = () => {
  const { filter, kind, openItem, scope, settings, words } = useLibraryAddress();
  const listed = useQuery(useLibraryQueries().scopes()).data;

  return (
    <>
      <Workspace
        scope={shownScope(scope, listed)}
        kind={kind}
        words={words}
        filter={filter}
        openItem={openItem}
        covered={settings}
      />
      {settings ? (
        <div className="fixed inset-0 bg-background text-foreground">
          <SettingsPage />
        </div>
      ) : null}
    </>
  );
};

type Opened = Extract<TabOpening, { kind: "open" }>;

const OpenLibrary = ({ library, queryClient }: Opened) => {
  // oxlint-disable-next-line react/hook-use-state -- a once-a-mount install: React's lazy initializer, with no value to keep
  useState(() => {
    const { cloud, wire, workspace } = library;
    installPageEditorHost({
      cloud,
      goes: libraryGoes,
      queryClient,
      wire,
      workspace,
    });
  });
  useImportUnloadAsk(library.session);
  useExportUnloadAsk(library.session);
  const standing = useSyncExternalStore(library.session.subscribe, library.session.get);

  if (standing.kind === "ended" && standing.why === "outdated") {
    return TOO_OLD;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <PageLibraryProvider library={library}>
        <ThemeProvider>
          <MotionPolicy>
            <TooltipProvider>
              <LibraryCommandsProvider>
                <WorkspaceLayout />
              </LibraryCommandsProvider>
              <ConfirmDialogHost />
              <AskDialogHost />
              <Toaster position="bottom-right" />
              <PausedWrites />
              <DesktopUpdateBanner />
            </TooltipProvider>
          </MotionPolicy>
        </ThemeProvider>
      </PageLibraryProvider>
    </QueryClientProvider>
  );
};

const reload = () => {
  window.location.reload();
};

export const LibraryLayout = ({ opening }: { readonly opening: TabOpening }) => (
  <div data-library>
    {opening.kind === "open" ? <OpenLibrary {...opening} /> : null}
    {opening.kind === "unreached" ? <OpenFailedPage reload={reload} /> : null}
  </div>
);

const OpenedLibrary = () => <LibraryLayout opening={use(pageTab.opening)} />;

export default OpenedLibrary;
