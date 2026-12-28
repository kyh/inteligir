import type { SyncMode, VaultOverview } from "@repo/contract/rpc/vault-contract";

import { Section } from "#/components/section.tsx";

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
    <AddressRow
      label="Save address"
      description={
        <>
          An app or shortcut sends a web page here, and it becomes a note in your vault&apos;s
          Bookmarks folder.
          {mode === "two-way" ? null : " Saving starts once two-way sync is on."}
        </>
      }
      value={overview.saveUrl}
    />
    <Keys
      keys={overview.keys}
      kind="save"
      placeholder="What it's for, such as Phone shortcut"
      what="Each one sends a key as its bearer token. The key only saves pages, and can't read anything."
    />
  </Section>
);
