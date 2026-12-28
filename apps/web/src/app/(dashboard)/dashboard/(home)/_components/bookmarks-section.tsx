import type { SyncMode, VaultOverview } from "@repo/contract/vault/vault-schema";

import { CopyField } from "#/components/copy-field.tsx";
import { Section } from "#/components/section.tsx";
import { Keys } from "./keys.tsx";

interface BookmarksSectionProps {
  mode: SyncMode;
  overview: Pick<VaultOverview, "keys" | "saveUrl">;
}

export const BookmarksSection = ({ mode, overview }: BookmarksSectionProps) => (
  <Section
    title="Bookmarks"
    description={
      <p>
        An app or shortcut sends a web page to the save address, and it becomes a note in your
        vault&apos;s Bookmarks folder.
        {mode === "two-way" ? null : " Saving starts once two-way sync is on."}
      </p>
    }
  >
    <CopyField label="Save address" value={overview.saveUrl} />
    <Keys
      description="Each app sends a key as its bearer token. The key only saves pages, and can't read anything."
      keys={overview.keys}
      kind="save"
      label="Save keys"
      nameLabel="App or shortcut"
      placeholder="Phone shortcut"
    />
  </Section>
);
