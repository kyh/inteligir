import type { SyncMode } from "@repo/contract/rpc/vault-contract";

import { Section } from "#/workspace/settings/settings-chrome.tsx";

import { AddressRow } from "./address-row.tsx";

export const ClaudeSection = ({ connectorUrl, mode }: { connectorUrl: string; mode: SyncMode }) => (
  <Section id="claude" title="Claude">
    <AddressRow
      label="Connector address"
      primary
      description={
        mode === "two-way"
          ? "In Claude, open Settings › Connectors, add a custom connector and paste this. It then works in every Claude app you're signed in to."
          : "In Claude, open Settings › Connectors, add a custom connector and paste this. It then works in every Claude app you're signed in to. Claude only reads until two-way sync is on."
      }
      value={connectorUrl}
    />
  </Section>
);
