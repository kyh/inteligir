"use client";

import type { ConnectionsOverview } from "@repo/contract/connections/connections-schema";
import type { SyncMode, VaultOverview } from "@repo/contract/vault/vault-schema";
import { Button } from "@repo/ui/components/ui/button";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";

import { CopyField } from "#/components/copy-field.tsx";
import { Section } from "#/components/section.tsx";
import { orpc } from "#/orpc/browser.ts";
import { throwPermanentError } from "#/orpc/throw-permanent-error.ts";
import { Connection } from "./connection.tsx";
import { TikTokImport } from "./tiktok-import.tsx";
import { useVaultChange } from "./use-vault-change.ts";
import { XAccount } from "./x-connection.tsx";

const RUNNING_READ_MS = 3000;

const bookmarks = (count: number) => `${String(count)} ${count === 1 ? "bookmark" : "bookmarks"}`;

const progressOf = ({
  failed,
  running,
  waiting,
}: Pick<ConnectionsOverview, "failed" | "running" | "waiting">) => {
  if (running) {
    return waiting === 0 ? "Looking for new bookmarks." : `Saving. ${bookmarks(waiting)} to go.`;
  }

  const left = waiting === 0 ? "" : `${bookmarks(waiting)} waiting to be saved.`;
  const lost = failed === 0 ? "" : `${bookmarks(failed)} couldn't be saved.`;

  return [left, lost].filter((text) => text !== "").join(" ") || "Everything found is saved.";
};

const Progress = ({ overview }: { overview: ConnectionsOverview }) => {
  const sync = useMutation(
    orpc.connections.sync.mutationOptions(useVaultChange("That didn't start. Try again.")),
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <output>{progressOf(overview)}</output>
      <Button
        variant="tertiary"
        size="compact"
        loading={sync.isPending || overview.running}
        onClick={() => {
          sync.mutate(undefined);
        }}
      >
        Check now
      </Button>
    </div>
  );
};

interface ConnectionsSectionProps {
  mode: SyncMode;
  overview: Pick<VaultOverview, "saveUrl">;
}

export const ConnectionsSection = ({ mode, overview }: ConnectionsSectionProps) => {
  const { data: connections } = throwPermanentError(
    useSuspenseQuery(
      orpc.connections.overview.queryOptions({
        refetchInterval: ({ state }) => (state.data?.running === true ? RUNNING_READ_MS : false),
      }),
    ),
  );

  const { failed, waiting, x, xCallbackUrl } = connections;

  return (
    <Section
      title="Connections"
      description={
        <p>
          What you bookmark in other apps lands in the Bookmarks folder too.
          {mode === "two-way" ? null : " Saving starts once two-way sync is on."}
        </p>
      }
    >
      <div className="space-y-4">
        {x === null && waiting + failed === 0 ? null : <Progress overview={connections} />}
        <XAccount x={x} xCallbackUrl={xCallbackUrl} />
        <TikTokImport />
        <Connection
          name="Any other app"
          detail={
            <p>
              IFTTT, Zapier, Make or a script of yours can send links here as a webhook. Make a save
              key under Bookmarks above, then have the app POST{" "}
              <code>{'{"url": "https://…"}'}</code> as JSON, with the header{" "}
              <code>Authorization: Bearer YOUR_SAVE_KEY</code>.
            </p>
          }
        >
          <CopyField label="Webhook address" value={overview.saveUrl} />
        </Connection>
      </div>
    </Section>
  );
};
