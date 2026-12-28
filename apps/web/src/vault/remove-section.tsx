import { Button } from "@repo/ui/components/button";
import { confirm } from "@repo/ui/lib/confirm";
import { useMutation } from "@tanstack/react-query";

import { Row, Section } from "#/components/section.tsx";
import { siteConfig } from "#/lib/site-config.ts";

import { useChange, useVaultCalls } from "./vault-calls.ts";

export const RemoveSection = () => {
  const calls = useVaultCalls();

  const remove = useMutation(
    calls.remove.mutationOptions(useChange("The vault couldn't be removed. Try again.")),
  );

  const handleRemove = async () => {
    if (
      await confirm({
        body: "This server's copy and its Obsidian sign-in are deleted for good. Your vault in Obsidian stays as it is.",
        confirmLabel: "Remove",
        destructive: true,
        title: `Remove the vault from ${siteConfig.name}?`,
      })
    ) {
      remove.mutate(undefined);
    }
  };

  return (
    <Section id="remove" title="Remove">
      <Row
        label={`Remove the vault from ${siteConfig.name}`}
        description="Deletes this server's copy and signs it out of Obsidian. Obsidian keeps yours."
      >
        <Button
          variant="destructive"
          disabled={remove.isPending}
          onClick={() => {
            void handleRemove();
          }}
        >
          Remove…
        </Button>
      </Row>
    </Section>
  );
};
