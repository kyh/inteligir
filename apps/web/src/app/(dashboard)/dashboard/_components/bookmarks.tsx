"use client";

import { DASHBOARD_PATH } from "@repo/contract/paths";
import { Button } from "@repo/ui/components/ui/button";
import Link from "next/link";

import { Panel, Row } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { siteConfig } from "#/lib/site-config.ts";
import { ConnectionsSection } from "./connections-section.tsx";
import { Keys } from "./keys.tsx";
import { WithVault } from "./with-vault.tsx";

const SavingWaits = () => (
  <Panel>
    <Row
      label="Two-way sync is off"
      hint="Nothing is saved into your vault until it's on."
      action={
        <Button render={<Link href={DASHBOARD_PATH} />} size="compact" variant="tertiary">
          Go to Vault
        </Button>
      }
    />
  </Panel>
);

const SavingSection = () => (
  <Section title="Save a page">
    <Panel>
      <Row
        label="In your browser"
        hint="Add the extension and connect it with a save key."
        action={
          <Button asChild size="compact" variant="tertiary">
            <a href={siteConfig.extensionUrl}>Get the extension</a>
          </Button>
        }
      />
      <Row
        label="On Android"
        hint="Open this site in Chrome and install it from the menu. It then shows up when you share a link."
      />
      <Row label="Anywhere else" hint="Ask Claude to save a link." />
    </Panel>
  </Section>
);

export const Bookmarks = () => (
  <WithVault>
    {({ overview, status: { mode } }) => (
      <>
        {mode === "two-way" ? null : <SavingWaits />}
        <ConnectionsSection overview={overview} />
        <SavingSection />
        <Keys
          description="An app saves pages with a key. Make one for each: it can't read anything."
          keys={overview.keys}
          kind="save"
          title="Save keys"
          nameLabel="Name of the app"
          placeholder="e.g. Browser extension"
        />
      </>
    )}
  </WithVault>
);
