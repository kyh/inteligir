"use client";

import { useId } from "react";
import type { SyncMode, SyncState, VaultStatus } from "@repo/contract/vault/vault-schema";
import { alertDialog } from "@repo/ui/components/alert-dialog";
import { Button } from "@repo/ui/components/button";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@repo/ui/components/field";
import { Switch } from "@repo/ui/components/switch";
import { useMutation } from "@tanstack/react-query";

import { Section } from "#/components/section.tsx";
import { timeAgo } from "#/lib/time-ago.ts";
import { orpc } from "#/orpc/browser.ts";
import { useVaultChange } from "./use-vault-change.ts";

const STATES = {
  "catching-up": "catching up with Obsidian",
  "not-set-up": "not syncing",
  paused: "syncing is paused",
  synced: "up to date with Obsidian",
} as const satisfies Record<SyncState["kind"], string>;

const DownloadAgain = () => {
  const downloadAgain = useMutation(
    orpc.vault.sync.downloadAgain.mutationOptions(useVaultChange("The download didn't start.")),
  );

  return (
    <div className="space-y-3">
      <Button
        loading={downloadAgain.isPending}
        onClick={() => {
          downloadAgain.mutate(undefined);
        }}
      >
        Download again
      </Button>
      <p className="text-muted-foreground text-sm">
        Takes what Obsidian has now, in place of this server&apos;s copy. It deletes nothing in
        Obsidian. Changes made here that Obsidian doesn&apos;t have yet are lost.
      </p>
    </div>
  );
};

const TwoWaySwitch = ({ mode }: { mode: SyncMode }) => {
  const id = useId();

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
        "Your agents can then change, move and delete notes, on every device that syncs this vault. Obsidian keeps earlier versions and deleted files, for a month on Sync Standard. Copy the vault folder somewhere safe first.",
      onConfirm: async () => {
        await setMode.mutateAsync({ mode: "two-way" });
      },
      title: "Turn on two-way sync?",
    });
  };

  return (
    <Field orientation="horizontal">
      <FieldContent>
        <FieldLabel htmlFor={id}>Two-way sync</FieldLabel>
        <FieldDescription>
          {mode === "two-way"
            ? "Changes and deletions made here reach all your devices."
            : "Off: your agents can read your notes, and nothing here is sent to Obsidian."}
        </FieldDescription>
      </FieldContent>
      <Switch
        id={id}
        checked={asked === "two-way"}
        disabled={setMode.isPending}
        onCheckedChange={handleChange}
      />
    </Field>
  );
};

const Detail = ({ lastSyncedAt, sync }: Pick<VaultStatus, "lastSyncedAt" | "sync">) => {
  switch (sync.kind) {
    case "paused": {
      return <p className="text-destructive">{sync.reason}</p>;
    }

    case "catching-up": {
      return sync.problem === null ? (
        <p className="text-muted-foreground">
          You can close this page. A large vault takes a while the first time.
        </p>
      ) : (
        <p className="text-destructive">{sync.problem}</p>
      );
    }

    case "not-set-up":
    case "synced": {
      return lastSyncedAt === null ? null : (
        <p className="text-muted-foreground">Last synced {timeAgo(new Date(lastSyncedAt))}.</p>
      );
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
  <Section title="Sync" description={<p>Keeps this server&apos;s copy in sync with Obsidian.</p>}>
    <div aria-live="polite" className="space-y-1 text-sm">
      <p className="font-medium">
        {vaultName}: {STATES[status.sync.kind]}
      </p>
      <Detail lastSyncedAt={status.lastSyncedAt} sync={status.sync} />
    </div>
    {status.sync.kind === "paused" ? <DownloadAgain /> : <TwoWaySwitch mode={status.mode} />}
  </Section>
);
