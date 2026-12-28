import type { SyncState, VaultStatus } from "@repo/contract/rpc/vault-contract";
import { Button } from "@repo/ui/components/button";
import { Switch } from "@repo/ui/components/switch";
import { confirm } from "@repo/ui/lib/confirm";
import { useMutation } from "@tanstack/react-query";

import { Row, Section } from "#/components/section.tsx";
import { relativeTimeLabel, useNow } from "#/lib/relative-time.ts";

import { useChange, useVaultCalls } from "./vault-calls.ts";

const TITLES = {
  "catching-up": "Catching up with Obsidian",
  "not-set-up": "Not syncing",
  paused: "Syncing is paused",
  synced: "Up to date with Obsidian",
} as const satisfies Record<SyncState["kind"], string>;

const Paused = () => {
  const calls = useVaultCalls();

  const downloadAgain = useMutation(
    calls.sync.downloadAgain.mutationOptions(useChange("The download didn't start.")),
  );

  return (
    <Row
      label="Take what Obsidian has now"
      description="Replaces this server's copy and deletes nothing in Obsidian. Changes made here that it doesn't have yet are lost."
    >
      <Button
        disabled={downloadAgain.isPending}
        onClick={() => {
          downloadAgain.mutate(undefined);
        }}
      >
        Download again
      </Button>
    </Row>
  );
};

const TwoWay = ({ mode }: Pick<VaultStatus, "mode">) => {
  const calls = useVaultCalls();

  const setMode = useMutation(
    calls.sync.setMode.mutationOptions(useChange("Two-way sync couldn't be switched.")),
  );

  const asked = setMode.isPending ? setMode.variables.mode : mode;

  const handleChange = async (on: boolean) => {
    if (
      !on ||
      (await confirm({
        body: "Your agents can then change, move and delete notes, on every device that syncs this vault. Obsidian keeps earlier versions and deleted files, for a month on Sync Standard. Copy the vault folder somewhere safe first.",
        confirmLabel: "Turn on",
        title: "Turn on two-way sync?",
      }))
    ) {
      setMode.mutate({ mode: on ? "two-way" : "read-only" });
    }
  };

  return (
    <Row
      label="Two-way sync"
      description={
        mode === "two-way"
          ? "Changes and deletions made here reach all your devices."
          : "Off: your agents can read your notes, and nothing here is sent to Obsidian."
      }
    >
      <span className="-mr-2.5 flex">
        <Switch
          aria-label="Two-way sync"
          checked={asked === "two-way"}
          disabled={setMode.isPending}
          onCheckedChange={(on) => {
            void handleChange(on);
          }}
        />
      </span>
    </Row>
  );
};

export const SyncSection = ({ status, vaultName }: { status: VaultStatus; vaultName: string }) => {
  const nowMs = useNow();
  const { lastSyncedAt, mode, sync } = status;

  const synced =
    lastSyncedAt === null
      ? null
      : `Last synced ${relativeTimeLabel(Date.parse(lastSyncedAt), nowMs, { inSentence: true })}.`;

  const detail = () => {
    switch (sync.kind) {
      case "paused": {
        return <span className="text-destructive select-text">{sync.reason}</span>;
      }

      case "catching-up": {
        return sync.problem === null ? (
          "You can close this page. A large vault takes a while the first time."
        ) : (
          <span className="text-destructive select-text">{sync.problem}</span>
        );
      }

      case "not-set-up":
      case "synced": {
        return synced ?? undefined;
      }

      default: {
        throw new Error(`unexpected ${String(sync satisfies never)}`);
      }
    }
  };

  return (
    <Section id="sync" title={`Vault: ${vaultName}`}>
      <div aria-live="polite">
        <Row label={TITLES[sync.kind]} description={detail()} />
      </div>
      {sync.kind === "paused" ? <Paused /> : <TwoWay mode={mode} />}
    </Section>
  );
};
