import type { VaultOverview } from "@repo/contract/rpc/vault-contract";
import { ConfirmDialogHost } from "@repo/ui/components/confirm-dialog";
import { Toaster } from "@repo/ui/components/sonner";
import { MotionPolicy } from "@repo/ui/lib/motion-policy";
import { ThemeProvider } from "@repo/ui/lib/theme";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Answer } from "#/components/answer.tsx";
import { siteConfig } from "#/lib/site-config.ts";

import { AgentsSection } from "./agents-section.tsx";
import { RemoveSection } from "./remove-section.tsx";
import { SavingSection } from "./saving-section.tsx";
import { ChooseVault, SignInToObsidian } from "./setup-steps.tsx";
import { SyncSection } from "./sync-section.tsx";
import {
  createPageQueryClient,
  createVaultCalls,
  useVaultCalls,
  VaultCallsProvider,
} from "./vault-calls.ts";

const CATCHING_UP_READ_MS = 3000;

const Vault = ({ overview }: { overview: VaultOverview }) => {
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
    <Answer
      query={status}
      failed="Your vault's server didn't answer. Reload in a minute."
      loading="Waking your vault. The first time takes a minute."
    >
      {(data) => {
        if (!data.signedIn) {
          return <SignInToObsidian />;
        }

        return (
          <div className="grid gap-10">
            {data.vaultName === null ? (
              <ChooseVault />
            ) : (
              <>
                <SyncSection status={data} vaultName={data.vaultName} />
                <AgentsSection mode={data.mode} overview={overview} />
                <SavingSection mode={data.mode} overview={overview} />
              </>
            )}
            <RemoveSection />
          </div>
        );
      }}
    </Answer>
  );
};

const VaultBody = () => {
  const overview = useQuery(useVaultCalls().overview.queryOptions());

  return (
    <Answer
      query={overview}
      failed="The page couldn't be read. Reload to try again."
      loading="Opening"
    >
      {(data) => <Vault overview={data} />}
    </Answer>
  );
};

const VaultPage = () => {
  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [calls] = useState(createVaultCalls);
  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [queryClient] = useState(createPageQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <VaultCallsProvider value={calls}>
        <ThemeProvider>
          <MotionPolicy>
            <main className="mx-auto w-full max-w-2xl px-6 pt-10 pb-24">
              <p className="m-0 text-body text-muted-foreground">{siteConfig.name}</p>
              <h1 className="mt-6 mb-8 text-display font-bold">Obsidian vault</h1>
              <VaultBody />
            </main>
            <ConfirmDialogHost />
            <Toaster position="bottom-right" />
          </MotionPolicy>
        </ThemeProvider>
      </VaultCallsProvider>
    </QueryClientProvider>
  );
};

export default VaultPage;
