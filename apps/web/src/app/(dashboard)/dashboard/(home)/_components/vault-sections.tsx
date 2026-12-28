"use client";

import { refusalText } from "@repo/contract/client/orpc-error";
import { Button } from "@repo/ui/components/button";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";

import { orpc } from "#/orpc/browser.ts";
import { throwPermanentError } from "#/orpc/throw-permanent-error.ts";
import { AgentsSection } from "./agents-section.tsx";
import { BookmarksSection } from "./bookmarks-section.tsx";
import { ChooseVaultSection } from "./choose-vault-section.tsx";
import { ConnectionsSection } from "./connections-section.tsx";
import { ObsidianSignInSection } from "./obsidian-sign-in-section.tsx";
import { RemoveSection } from "./remove-section.tsx";
import { SyncSection } from "./sync-section.tsx";
import { Waiting } from "./waiting.tsx";

const CATCHING_UP_READ_MS = 3000;

export const VaultSections = () => {
  const { data: overview } = throwPermanentError(
    useSuspenseQuery(orpc.vault.overview.queryOptions()),
  );

  const status = useQuery(
    orpc.vault.status.queryOptions({
      // WARNING: every read keeps the vault's machine awake, so a page left open asks only while it waits.
      refetchInterval: ({ state }) =>
        state.data?.sync.kind === "catching-up" ? CATCHING_UP_READ_MS : false,
    }),
  );

  if (status.data === undefined) {
    return status.isError ? (
      <div className="space-y-4">
        <p role="alert" className="text-destructive text-sm">
          {refusalText(status.error, "Your vault's server didn't answer.")}
        </p>
        <Button
          variant="outline"
          loading={status.isFetching}
          onClick={() => {
            void status.refetch();
          }}
        >
          Try again
        </Button>
      </div>
    ) : (
      <Waiting>Waking your vault. The first time takes a minute.</Waiting>
    );
  }

  const { data } = status;

  if (!data.signedIn) {
    return <ObsidianSignInSection />;
  }

  return (
    <div>
      {data.vaultName === null ? (
        <ChooseVaultSection />
      ) : (
        <>
          <SyncSection status={data} vaultName={data.vaultName} />
          <AgentsSection mode={data.mode} overview={overview} />
          <BookmarksSection mode={data.mode} overview={overview} />
          <ConnectionsSection mode={data.mode} overview={overview} />
        </>
      )}
      <RemoveSection />
    </div>
  );
};
