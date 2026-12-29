"use client";

import { Button } from "@repo/ui/components/ui/button";

import { Panel, Row } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { siteConfig } from "#/lib/site-config.ts";
import { ConnectionsSection } from "./connections-section.tsx";
import { Keys } from "./keys.tsx";
import { NoDevice } from "./no-device.tsx";
import { useOverview } from "./use-overview.ts";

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

export const Bookmarks = () => {
  const overview = useOverview();

  return (
    <>
      <NoDevice keys={overview.keys} />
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
  );
};
