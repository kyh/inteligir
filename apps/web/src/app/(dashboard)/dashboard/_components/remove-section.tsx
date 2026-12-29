"use client";

import { alertDialog } from "@repo/ui/components/alert-dialog";
import type { VaultOverview } from "@repo/contract/vault/vault-schema";
import { Button } from "@repo/ui/components/ui/button";
import { useMutation } from "@tanstack/react-query";

import { Panel, Row } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { siteConfig } from "#/lib/site-config.ts";
import { orpc } from "#/orpc/browser.ts";
import { useVaultChange } from "./use-vault-change.ts";

const filesOf = (count: number) => (count === 1 ? "1 file" : `${count.toLocaleString("en")} files`);

export const RemoveSection = ({ files }: Pick<VaultOverview, "files">) => {
  const remove = useMutation(
    orpc.vault.remove.mutationOptions(useVaultChange("The vault couldn't be removed. Try again.")),
  );

  const ask = () => {
    alertDialog.confirm({
      confirmLabel: "Remove the vault",
      destructive: true,
      description:
        "The copy here is deleted for good, with anything that hasn't reached a device yet, and every device is disconnected. The notes on your devices stay. So do agents, their keys and your other connections, which will reach the next vault you connect here.",
      onConfirm: async () => {
        await remove.mutateAsync(undefined);
      },
      title: `Remove the vault from ${siteConfig.name}?`,
    });
  };

  return (
    <Section title="Remove">
      <Panel>
        <Row
          label={`The copy here: ${filesOf(files)}`}
          hint="Deletes it and disconnects your devices. The notes on them stay."
          action={
            <Button size="compact" variant="destructive" onClick={ask}>
              Remove the vault
            </Button>
          }
        />
      </Panel>
    </Section>
  );
};
