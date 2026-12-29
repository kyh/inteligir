"use client";

import { refusalText } from "@repo/contract/client/orpc-error";
import { DASHBOARD_PATH } from "@repo/contract/paths";
import type { VaultOverview, VaultStatus } from "@repo/contract/vault/vault-schema";
import { Button } from "@repo/ui/components/ui/button";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import Link from "next/link";

import { Panel, Row } from "#/components/panel.tsx";
import { orpc } from "#/orpc/browser.ts";
import { throwPermanentError } from "#/orpc/throw-permanent-error.ts";
import { Waiting } from "./waiting.tsx";

const CATCHING_UP_READ_MS = 3000;

const ConnectFirst = () => (
  <Panel>
    <Row
      label="No vault yet"
      hint="Connect your Obsidian vault first."
      action={
        <Button render={<Link href={DASHBOARD_PATH} />} size="compact" variant="tertiary">
          Connect your vault
        </Button>
      }
    />
  </Panel>
);

interface OpenVault {
  overview: VaultOverview;
  status: VaultStatus;
  vaultName: string;
}

interface WithVaultProps {
  children: (vault: OpenVault) => React.ReactElement;
  /** What to show until a vault is chosen. */
  otherwise?: React.ComponentType<Pick<VaultStatus, "signedIn">>;
}

/** Wakes the vault, and draws what needs one once there is one. */
export const WithVault = ({ children, otherwise: Otherwise = ConnectFirst }: WithVaultProps) => {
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
        <p role="alert" className="text-destructive">
          {refusalText(status.error, "Your vault's server didn't answer.")}
        </p>
        <Button
          variant="tertiary"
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

  const { vaultName } = status.data;

  if (!status.data.signedIn || vaultName === null) {
    return <Otherwise signedIn={status.data.signedIn} />;
  }

  return children({ overview, status: status.data, vaultName });
};
