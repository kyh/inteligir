"use client";

import type { SyncMode, VaultOverview } from "@repo/contract/vault/vault-schema";
import { Button } from "@repo/ui/components/ui/button";
import { useMutation } from "@tanstack/react-query";

import { CopyField } from "#/components/copy-field.tsx";
import { Section } from "#/components/section.tsx";
import { timeAgo } from "#/lib/time-ago.ts";
import { orpc } from "#/orpc/browser.ts";
import { AccessList, AccessRow } from "./access-list.tsx";
import { Keys } from "./keys.tsx";
import { useVaultChange } from "./use-vault-change.ts";

const Assistants = ({ assistants }: Pick<VaultOverview, "assistants">) => {
  const disconnect = useMutation(
    orpc.vault.assistants.disconnect.mutationOptions(
      useVaultChange("It couldn't be disconnected. Try again."),
    ),
  );

  return (
    <AccessList label="Connected">
      {assistants.map((assistant) => (
        <AccessRow
          key={assistant.id}
          name={assistant.name}
          detail={`${assistant.canChange ? "Reads and changes notes" : "Only reads"}. Connected ${timeAgo(assistant.connectedAt)}.`}
        >
          <Button
            variant="ghost"
            size="compact"
            aria-label={`Disconnect ${assistant.name}`}
            loading={disconnect.isPending && disconnect.variables.id === assistant.id}
            onClick={() => {
              disconnect.mutate({ id: assistant.id });
            }}
          >
            Disconnect
          </Button>
        </AccessRow>
      ))}
    </AccessList>
  );
};

interface AgentsSectionProps {
  mode: SyncMode;
  overview: Pick<VaultOverview, "assistants" | "connectorUrl" | "keys">;
}

export const AgentsSection = ({ mode, overview }: AgentsSectionProps) => (
  <Section
    title="Claude and other agents"
    description={
      <>
        <p>
          In Claude, open Settings › Connectors, add a custom connector and paste the address. It
          then works in every Claude app you&apos;re signed in to.
        </p>
        <p>
          For other agents, add the address as a remote MCP server.
          {mode === "two-way" ? null : " They only read until two-way sync is on."}
        </p>
      </>
    }
  >
    <CopyField label="Connector address" value={overview.connectorUrl} />
    {overview.assistants.length === 0 ? null : <Assistants assistants={overview.assistants} />}
    <Keys
      description="An agent that can't open a sign-in page connects with a key instead, sent as a bearer token. It can read everything in the vault, and change it while two-way sync is on."
      keys={overview.keys}
      kind="vault"
      label="Agent keys"
      nameLabel="Name of the agent"
      placeholder="e.g. Nightly script"
    />
  </Section>
);
