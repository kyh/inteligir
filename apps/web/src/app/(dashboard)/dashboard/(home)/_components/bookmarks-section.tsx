import type { SyncMode, VaultOverview } from "@repo/contract/vault/vault-schema";

import { CopyField } from "#/components/copy-field.tsx";
import { Section } from "#/components/section.tsx";
import { siteConfig } from "#/lib/site-config.ts";
import { Keys } from "./keys.tsx";

interface BookmarksSectionProps {
  mode: SyncMode;
  overview: Pick<VaultOverview, "keys" | "saveUrl">;
}

export const BookmarksSection = ({ mode, overview }: BookmarksSectionProps) => (
  <Section
    title="Bookmarks"
    description={
      <>
        <p>
          A web page you save becomes a note in your vault&apos;s Bookmarks folder, with its text
          and images.
          {mode === "two-way" ? null : " Saving starts once two-way sync is on."}
        </p>
        <p>
          <strong className="text-foreground font-medium">In your browser:</strong> add the{" "}
          <a className="underline underline-offset-4" href={siteConfig.extensionUrl}>
            extension
          </a>{" "}
          and connect it with a save key.
        </p>
        <p>
          <strong className="text-foreground font-medium">On Android:</strong> open this site in
          Chrome and install it from the menu. It then shows up when you share a link.
        </p>
        <p>
          <strong className="text-foreground font-medium">Anywhere else:</strong> ask Claude to save
          a link, or send it to the save address.
        </p>
      </>
    }
  >
    <Keys
      description="Make one for each app. It only saves pages, and can't read anything."
      keys={overview.keys}
      kind="save"
      label="Save keys"
      nameLabel="App or shortcut"
      placeholder="Browser extension"
    />
    <CopyField
      label="Save address"
      value={overview.saveUrl}
      description="For apps and shortcuts of your own, which send a save key as the bearer token. The extension takes this site's own address instead."
    />
  </Section>
);
