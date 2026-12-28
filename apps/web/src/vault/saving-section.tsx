import type { SyncMode, VaultOverview } from "@repo/contract/rpc/vault-contract";

import { Row, Section } from "#/components/section.tsx";
import { siteConfig } from "#/lib/site-config.ts";

import { AddressRow } from "./address-row.tsx";
import { Keys } from "./keys.tsx";

export const SavingSection = ({
  mode,
  overview,
}: {
  mode: SyncMode;
  overview: Pick<VaultOverview, "keys" | "saveUrl">;
}) => (
  <Section id="saving" title="Saving bookmarks">
    <Row
      label="In your browser"
      description={
        <>
          The{" "}
          <a
            href={siteConfig.extensionGuide}
            className="text-foreground underline"
            rel="noreferrer"
            target="_blank"
          >
            extension
          </a>{" "}
          saves the page you&apos;re on into your vault&apos;s Bookmarks folder, with its images. It
          asks for this site&apos;s address and a save key.
          {mode === "two-way" ? null : " Saving starts once two-way sync is on."}
        </>
      }
    />
    <Row
      label="On Android"
      description="Open this site in Chrome and install it from the menu, under Add to Home screen. It then shows in the Share menu of every app."
    />
    <AddressRow
      label="From anything else"
      description="An app or shortcut can send a link here with a save key."
      value={overview.saveUrl}
    />
    <Keys
      keys={overview.keys}
      kind="save"
      placeholder="What it's for, such as Phone shortcut"
      what="Make one for the extension and for each app. A key only saves pages, and can't read anything."
    />
  </Section>
);
