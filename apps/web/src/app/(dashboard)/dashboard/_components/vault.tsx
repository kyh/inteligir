"use client";

import type { VaultOverview } from "@repo/contract/vault/vault-schema";
import { Button } from "@repo/ui/components/ui/button";

import { CopyField } from "@repo/ui/components/copy-field";
import { Panel, Row } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { siteConfig } from "#/lib/site-config.ts";
import { AccountSection } from "./account-section.tsx";
import { Keys } from "./keys.tsx";
import { RemoveSection } from "./remove-section.tsx";
import { useOverview } from "./use-overview.ts";

const connectLink = (siteUrl: string, key: string) =>
  `obsidian://inteligir?${new URLSearchParams({ key, site: siteUrl }).toString()}`;

interface OpenObsidianProps extends Pick<VaultOverview, "siteUrl"> {
  madeKey: string;
}

const OpenObsidian = ({ madeKey, siteUrl }: OpenObsidianProps) => (
  <>
    <Row
      label="Now open Obsidian"
      hint="It asks before anything syncs."
      action={
        <Button asChild size="compact">
          <a href={connectLink(siteUrl, madeKey)}>Open Obsidian</a>
        </Button>
      }
    />
    <p className="text-caption text-muted-foreground text-pretty">
      Nothing happened? Check that the plugin is installed and turned on, or paste these two into
      its settings.
    </p>
    <CopyField label="Site" value={siteUrl} />
    <CopyField label="Device key" description="It isn’t shown again." value={madeKey} />
  </>
);

export const Vault = () => {
  const overview = useOverview();

  return (
    <>
      <Section title="Obsidian">
        <Panel>
          <Row
            label="Get the plugin"
            hint="It keeps the notes on your devices and the copy here the same. Install it on each device you want to sync."
            action={
              <Button asChild size="compact" variant="tertiary">
                <a href={siteConfig.pluginUrl}>How to install it</a>
              </Button>
            }
          />
        </Panel>
      </Section>
      <Keys
        description="With the plugin installed, open this page on the device, name it and connect. A disconnected device keeps its notes."
        keys={overview.keys}
        kind="sync"
        title="Devices"
        nameLabel="Name of this device"
        placeholder="e.g. MacBook"
      >
        {(key) => <OpenObsidian madeKey={key} siteUrl={overview.siteUrl} />}
      </Keys>
      {overview.files === 0 && !overview.keys.some(({ kind }) => kind === "sync") ? null : (
        <RemoveSection files={overview.files} />
      )}
      {overview.account === null ? null : <AccountSection {...overview.account} />}
    </>
  );
};
