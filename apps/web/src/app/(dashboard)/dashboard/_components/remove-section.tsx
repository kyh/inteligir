"use client";

import { alertDialog } from "@repo/ui/components/alert-dialog";
import { Button } from "@repo/ui/components/ui/button";
import { useMutation } from "@tanstack/react-query";

import { Panel, Row } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { siteConfig } from "#/lib/site-config.ts";
import { orpc } from "#/orpc/browser.ts";
import { useVaultChange } from "./use-vault-change.ts";

export const RemoveSection = () => {
  const remove = useMutation(
    orpc.vault.remove.mutationOptions(useVaultChange("The vault couldn't be removed. Try again.")),
  );

  const ask = () => {
    alertDialog.confirm({
      confirmLabel: "Remove the vault",
      destructive: true,
      description:
        "This server's copy and its Obsidian sign-in are deleted for good. Your vault in Obsidian stays as it is. Keys, agents and other connections stay too, and will reach the next vault you connect here.",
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
          label="This server's copy"
          hint="Deletes it and signs this server out of Obsidian. Your vault in Obsidian stays as it is."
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
