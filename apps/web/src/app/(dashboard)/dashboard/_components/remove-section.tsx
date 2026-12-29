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
    orpc.vault.remove.mutationOptions(useVaultChange("The copy couldn't be deleted. Try again.")),
  );

  const ask = () => {
    alertDialog.confirm({
      confirmLabel: "Delete this copy",
      destructive: true,
      description:
        "It is deleted for good, with anything that hasn't reached a device yet, and every device is disconnected. The notes on your devices stay. So do agents, their keys and your other connections, which will reach the next vault you connect here.",
      onConfirm: async () => {
        await remove.mutateAsync(undefined);
      },
      title: `Delete the copy on ${siteConfig.name}?`,
    });
  };

  return (
    <Section title="This site's copy">
      <Panel>
        <Row
          label={filesOf(files)}
          hint="Deleting this copy also disconnects your devices. The notes on them stay."
          action={
            <Button size="compact" variant="destructive" onClick={ask}>
              Delete this copy
            </Button>
          }
        />
      </Panel>
    </Section>
  );
};
