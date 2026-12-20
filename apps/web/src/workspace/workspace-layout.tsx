import { ConfirmDialogHost } from "@repo/ui/components/confirm-dialog";
import { Toaster } from "@repo/ui/components/sonner";
import { TooltipProvider } from "@repo/ui/components/tooltip";
import { MotionPolicy } from "@repo/ui/lib/motion-policy";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { use, useSyncExternalStore } from "react";

import { ThemeProvider } from "#/components/theme-provider.tsx";

import { PageWorkspaceProvider, useWorkspaceQueries } from "./cloud/workspace-context.tsx";
import { PausedWrites } from "./cloud/needs-connection.tsx";
import { OpenFailedPage } from "./cloud/open-failed-page.tsx";
import { DesktopUpdateBanner } from "./desktop-update-banner.tsx";
import { useExportUnloadAsk } from "./export/export-run.ts";
import { useImportUnloadAsk } from "./import/import-run.ts";
import { AskDialogHost } from "./workspace/ask-dialog-host.tsx";
import { WorkspaceCommandsProvider } from "./workspace/workspace-commands-context.tsx";
import { shownScope } from "./workspace-address.ts";
import { useWorkspaceAddress } from "./workspace-history.ts";
import { pageTab } from "./workspace-tab.ts";
import type { TabOpening } from "./workspace-tab.ts";
import { useReminderAlerts } from "./reminders/reminder-alerts.ts";
import { SettingsPage } from "./settings/settings-page.tsx";
import { Frame } from "./frame.tsx";

const TOO_OLD =
  "This browser is too old to open your workspace. Update it, or open the workspace in another browser.";

const FrameLayout = () => {
  const { filter, kind, openFile, scope, settings, view, words } = useWorkspaceAddress();
  const listed = useQuery(useWorkspaceQueries().scopes()).data;
  useReminderAlerts();

  return (
    <>
      <Frame
        scope={shownScope(scope, listed)}
        kind={kind}
        words={words}
        filter={filter}
        openFile={openFile}
        view={view}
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

const OpenWorkspace = ({ workspace, queryClient }: Opened) => {
  useImportUnloadAsk(workspace.session);
  useExportUnloadAsk(workspace.session);
  const standing = useSyncExternalStore(workspace.session.subscribe, workspace.session.get);

  if (standing.kind === "ended" && standing.why === "outdated") {
    return TOO_OLD;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <PageWorkspaceProvider workspace={workspace}>
        <ThemeProvider>
          <MotionPolicy>
            <TooltipProvider>
              <WorkspaceCommandsProvider>
                <FrameLayout />
              </WorkspaceCommandsProvider>
              <ConfirmDialogHost />
              <AskDialogHost />
              <Toaster position="bottom-right" />
              <PausedWrites />
              <DesktopUpdateBanner />
            </TooltipProvider>
          </MotionPolicy>
        </ThemeProvider>
      </PageWorkspaceProvider>
    </QueryClientProvider>
  );
};

const reload = () => {
  window.location.reload();
};

const WorkspaceLayout = ({ opening }: { readonly opening: TabOpening }) => (
  <div data-workspace>
    {opening.kind === "open" ? <OpenWorkspace {...opening} /> : null}
    {opening.kind === "unreached" ? <OpenFailedPage reload={reload} /> : null}
  </div>
);

const OpenedWorkspace = () => <WorkspaceLayout opening={use(pageTab.opening)} />;

export default OpenedWorkspace;
