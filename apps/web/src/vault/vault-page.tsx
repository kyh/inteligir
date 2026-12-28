import { WORKSPACE_PAGE_PATH } from "@repo/contract/workspace-page";
import { LoadingState } from "@repo/ui/ai/loading-state";
import { Button } from "@repo/ui/components/button";
import { ConfirmDialogHost } from "@repo/ui/components/confirm-dialog";
import { Toaster } from "@repo/ui/components/sonner";
import { TooltipProvider } from "@repo/ui/components/tooltip";
import { MotionPolicy } from "@repo/ui/lib/motion-policy";
import { QueryClientProvider, useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { ThemeProvider } from "#/components/theme-provider.tsx";
import { siteConfig } from "#/lib/site-config.ts";
import { WorkspaceAnswer } from "#/workspace/cloud/needs-connection.tsx";
import { createPageQueryClient } from "#/workspace/cloud/v1.ts";

import { BackupSection } from "./backup-section.tsx";
import { ClaudeSection } from "./claude-section.tsx";
import { RemoveSection } from "./remove-section.tsx";
import { SaveKeysSection } from "./save-keys-section.tsx";
import { ChooseVault, SignInToObsidian } from "./setup-steps.tsx";
import { SyncSection } from "./sync-section.tsx";
import { createVaultCalls, useChange, useVaultCalls, VaultCallsProvider } from "./vault-calls.ts";

const CATCHING_UP_READ_MS = 3000;

const TurnOn = () => {
  const calls = useVaultCalls();
  const turnOn = useMutation(calls.turnOn.mutationOptions(useChange("That didn't work.")));

  return (
    <div className="grid gap-4 text-body">
      <p className="m-0">
        {siteConfig.name} keeps its own synced copy of one Obsidian vault, so Claude can read and
        change your notes from any device, with your computer off. You need an Obsidian Sync
        subscription.
      </p>
      <p className="m-0 text-muted-foreground">
        The copy is readable on our server, even if your vault is encrypted in Obsidian. It starts
        read-only.
      </p>
      <Button
        className="justify-self-start"
        disabled={turnOn.isPending}
        onClick={() => {
          turnOn.mutate(undefined);
        }}
      >
        Set up my vault
      </Button>
    </div>
  );
};

const Vault = ({
  overview,
}: {
  overview: { readonly connectorUrl: string; readonly saveUrl: string } & Pick<
    React.ComponentProps<typeof SaveKeysSection>,
    "saveKeys"
  >;
}) => {
  const calls = useVaultCalls();

  const status = useQuery(
    calls.status.queryOptions({
      // Every read keeps the server's copy awake, so a page left open asks only while it waits.
      refetchInterval: ({ state }) =>
        state.data?.sync.kind === "catching-up" ? CATCHING_UP_READ_MS : false,
      refetchOnWindowFocus: true,
    }),
  );

  return (
    <div className="grid gap-10">
      <WorkspaceAnswer
        query={status}
        failed="Your vault's server didn't answer. Reload in a minute."
        loading={<LoadingState label="Waking your vault. The first time takes a minute." />}
      >
        {(data) => {
          if (!data.signedIn) {
            return <SignInToObsidian />;
          }

          if (data.vaultName === null) {
            return <ChooseVault />;
          }

          return (
            <>
              <SyncSection status={data} vaultName={data.vaultName} />
              <ClaudeSection connectorUrl={overview.connectorUrl} mode={data.mode} />
              <BackupSection backup={data.backup} />
              <SaveKeysSection
                mode={data.mode}
                saveKeys={overview.saveKeys}
                saveUrl={overview.saveUrl}
              />
            </>
          );
        }}
      </WorkspaceAnswer>
      <RemoveSection />
    </div>
  );
};

const VaultBody = () => {
  const overview = useQuery(useVaultCalls().overview.queryOptions());

  return (
    <WorkspaceAnswer query={overview} failed="The page couldn't be read. Reload to try again.">
      {(data) => (data.kind === "off" ? <TurnOn /> : <Vault overview={data} />)}
    </WorkspaceAnswer>
  );
};

const VaultPage = ({ email }: { email: string }) => {
  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [calls] = useState(createVaultCalls);
  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [queryClient] = useState(createPageQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <VaultCallsProvider value={calls}>
        <ThemeProvider>
          <MotionPolicy>
            <TooltipProvider>
              <main className="mx-auto w-full max-w-2xl px-6 pt-10 pb-24">
                <Link
                  href={WORKSPACE_PAGE_PATH}
                  className="text-body text-muted-foreground hover:text-foreground"
                >
                  {siteConfig.name}
                </Link>
                <h1 className="mt-6 mb-1 text-display font-bold">Obsidian vault</h1>
                <p className="mt-0 mb-8 text-body text-muted-foreground">
                  You&apos;re signed in as {email}.
                </p>
                <VaultBody />
              </main>
              <ConfirmDialogHost />
              <Toaster position="bottom-right" />
            </TooltipProvider>
          </MotionPolicy>
        </ThemeProvider>
      </VaultCallsProvider>
    </QueryClientProvider>
  );
};

export default VaultPage;
