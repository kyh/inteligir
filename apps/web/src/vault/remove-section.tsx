import { Button } from "@repo/ui/components/button";
import { confirm } from "@repo/ui/lib/confirm";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { showRefusal } from "#/workspace/cloud/show-refusal.ts";
import { siteConfig } from "#/lib/site-config.ts";
import { Row, Section } from "#/workspace/settings/settings-chrome.tsx";

import { useVaultCalls } from "./vault-calls.ts";

export const RemoveSection = () => {
  const calls = useVaultCalls();

  const queryClient = useQueryClient();

  const remove = useMutation(
    calls.remove.mutationOptions({
      onError: showRefusal("The vault couldn't be removed. Try again."),
      onSuccess: async () => {
        // The rest of the page's answers are of a vault that is gone.
        await queryClient.invalidateQueries({ queryKey: calls.overview.key() });
        queryClient.removeQueries({ queryKey: calls.status.key() });
        queryClient.removeQueries({ queryKey: calls.obsidian.key() });
      },
    }),
  );

  const handleRemove = async () => {
    if (
      await confirm({
        body: "Our copy, its earlier versions, the Obsidian sign-in and the save keys are deleted for good. Your vault in Obsidian stays as it is.",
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
        description="Deletes our copy and its earlier versions. Obsidian keeps yours."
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
