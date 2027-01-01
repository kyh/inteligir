"use client";

import type { PluginsOverview } from "@repo/contract/plugins/plugins-schema";
import type { VaultOverview } from "@repo/contract/vault/vault-schema";
import { Button } from "@repo/ui/components/ui/button";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";

import { CopyField } from "@repo/ui/components/copy-field";
import { Section } from "#/components/section.tsx";
import { orpc } from "#/orpc/browser.ts";
import { throwPermanentError } from "#/orpc/throw-permanent-error.ts";
import { Plugin } from "./plugin.tsx";
import { RaindropAccount } from "./raindrop-plugin.tsx";
import { TikTokImport } from "./tiktok-plugin.tsx";
import { useVaultChange } from "./use-vault-change.ts";
import { XAccount } from "./x-plugin.tsx";

const RUNNING_READ_MS = 3000;

const bookmarks = (count: number) => `${String(count)} ${count === 1 ? "bookmark" : "bookmarks"}`;

const progressOf = ({
  failed,
  running,
  waiting,
}: Pick<PluginsOverview, "failed" | "running" | "waiting">) => {
  if (running) {
    return waiting === 0 ? "Looking for new bookmarks." : `Saving. ${bookmarks(waiting)} to go.`;
  }

  const left = waiting === 0 ? "" : `${bookmarks(waiting)} waiting to be saved.`;
  const lost = failed === 0 ? "" : `${bookmarks(failed)} couldn't be saved.`;

  return [left, lost].filter((text) => text !== "").join(" ") || "Everything found is saved.";
};

const Progress = ({ overview }: { overview: PluginsOverview }) => {
  const sync = useMutation(
    orpc.plugins.sync.mutationOptions(useVaultChange("That didn't start. Try again.")),
  );

  return (
    <div className="flex items-center justify-between gap-4">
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

interface PluginsSectionProps {
  overview: Pick<VaultOverview, "saveUrl">;
}

export const PluginsSection = ({ overview }: PluginsSectionProps) => {
  const { data: plugins } = throwPermanentError(
    useSuspenseQuery(
      orpc.plugins.overview.queryOptions({
        refetchInterval: ({ state }) => (state.data?.running === true ? RUNNING_READ_MS : false),
      }),
    ),
  );

  const { failed, raindrop, waiting, x, xCallbackUrl } = plugins;

  return (
    <Section title="Bookmarks elsewhere" description={<p>Each new one becomes a note.</p>}>
      {x === null && raindrop === null && waiting + failed === 0 ? null : (
        <Progress overview={plugins} />
      )}
      <XAccount x={x} xCallbackUrl={xCallbackUrl} />
      <RaindropAccount raindrop={raindrop} />
      <TikTokImport />
      <Plugin
        name="Any other app"
        detail={
          <p>
            IFTTT, Zapier, Make or a script of yours can save links here. Make a save key below,
            then have the app POST <code>{'{"url": "https://…"}'}</code> as JSON, with the header{" "}
            <code>Authorization: Bearer YOUR_SAVE_KEY</code>.
          </p>
        }
      >
        <CopyField label="Save address" value={overview.saveUrl} />
      </Plugin>
    </Section>
  );
};
