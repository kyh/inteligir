"use client";

import type { SyncMode, SyncState, VaultStatus } from "@repo/contract/vault/vault-schema";
import { alertDialog } from "@repo/ui/components/alert-dialog";
import { Button } from "@repo/ui/components/ui/button";
import { Switch } from "@repo/ui/components/ui/switch";
import { useMutation } from "@tanstack/react-query";

import { Panel, Row } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { timeAgo } from "#/lib/time-ago.ts";
import { orpc } from "#/orpc/browser.ts";
import { useVaultChange } from "./use-vault-change.ts";

const STATES = {
  "catching-up": "Catching up with Obsidian",
  "not-set-up": "Not syncing",
  paused: "Syncing is paused",
  synced: "Up to date with Obsidian",
} as const satisfies Record<SyncState["kind"], string>;

const DownloadAgain = () => {
  const downloadAgain = useMutation(
    orpc.vault.sync.downloadAgain.mutationOptions(useVaultChange("The download didn't start.")),
  );

  return (
    <Row
      label="Start from Obsidian's copy"
      hint="Takes what Obsidian has now, in place of this server's copy. It deletes nothing in Obsidian. Changes made here that Obsidian doesn't have yet are lost."
      action={
        <Button
          size="compact"
          loading={downloadAgain.isPending}
          onClick={() => {
            downloadAgain.mutate(undefined);
          }}
        >
          Download again
        </Button>
      }
    />
  );
};

const TwoWaySwitch = ({ mode }: { mode: SyncMode }) => {
  const setMode = useMutation(
    orpc.vault.sync.setMode.mutationOptions(
      useVaultChange("Two-way sync couldn't be switched. Try again."),
    ),
  );

  const asked = setMode.isPending ? setMode.variables.mode : mode;

  const handleChange = (on: boolean) => {
    if (!on) {
      setMode.mutate({ mode: "read-only" });

      return;
    }

    alertDialog.confirm({
      confirmLabel: "Turn on",
      description:
        "Your agents can then change, move and delete notes on every device that syncs this vault. Copy the vault folder somewhere safe first. Obsidian can bring back older versions and deleted notes, for a month on its Standard plan.",
      onConfirm: async () => {
        await setMode.mutateAsync({ mode: "two-way" });
      },
      title: "Turn on two-way sync?",
    });
  };

  return (
    <Row
      label={<span aria-hidden>Two-way sync</span>}
      hint={
        mode === "two-way"
          ? "Changes and deletions made here reach all your devices."
          : "Off: your agents can read your notes, and nothing here is sent to Obsidian."
      }
      action={
        <Switch
          className="-mr-3 [&>span:last-child]:sr-only"
          label="Two-way sync"
          checked={asked === "two-way"}
          disabled={setMode.isPending}
          onToggle={() => {
            handleChange(asked !== "two-way");
          }}
        />
      }
    />
  );
};

const Detail = ({ lastSyncedAt, sync }: Pick<VaultStatus, "lastSyncedAt" | "sync">) => {
  switch (sync.kind) {
    case "paused": {
      return <p className="text-destructive">{sync.reason}</p>;
    }

    case "catching-up": {
      return sync.problem === null ? (
        <p>You can close this page. A large vault takes a while the first time.</p>
      ) : (
        <p className="text-destructive">{sync.problem}</p>
      );
    }

    case "not-set-up":
    case "synced": {
      return lastSyncedAt === null ? null : <p>Last synced {timeAgo(new Date(lastSyncedAt))}.</p>;
    }

    default: {
      return sync satisfies never;
    }
  }
};

interface SyncSectionProps {
  status: VaultStatus;
  vaultName: string;
}

export const SyncSection = ({ status, vaultName }: SyncSectionProps) => (
  <Section title="Sync">
    <Panel>
      <div aria-live="polite">
        <Row
          label={`Vault: ${vaultName}`}
          hint={
            <>
              <p>{STATES[status.sync.kind]}</p>
              <Detail lastSyncedAt={status.lastSyncedAt} sync={status.sync} />
            </>
          }
        />
      </div>
      {status.sync.kind === "paused" ? <DownloadAgain /> : <TwoWaySwitch mode={status.mode} />}
    </Panel>
  </Section>
);
