"use client";

import type { VaultOverview } from "@repo/contract/vault/vault-schema";
import { Button } from "@repo/ui/components/ui/button";
import { useMutation } from "@tanstack/react-query";

import { CopyField } from "@repo/ui/components/copy-field";
import { Panel, Row } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { timeAgo } from "#/lib/time-ago.ts";
import { orpc } from "#/orpc/browser.ts";
import { Keys } from "./keys.tsx";
import { NoDevice } from "./no-device.tsx";
import { useOverview } from "./use-overview.ts";
import { useVaultChange } from "./use-vault-change.ts";

const Connected = ({ assistants }: Pick<VaultOverview, "assistants">) => {
  const disconnect = useMutation(
    orpc.vault.assistants.disconnect.mutationOptions(
      useVaultChange("It couldn't be disconnected. Try again."),
    ),
  );

  return (
    <Section title="Connected">
      <Panel>
        {assistants.map((assistant) => (
          <Row
            key={assistant.id}
            label={assistant.name}
            hint={`${assistant.canChange ? "Reads and changes notes" : "Only reads"}. Connected ${timeAgo(assistant.connectedAt)}.`}
            action={
              <Button
                className="-mr-3"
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
            }
          />
        ))}
      </Panel>
    </Section>
  );
};

export const Agents = () => {
  const { assistants, connectorUrl, keys } = useOverview();

  return (
    <>
      <NoDevice keys={keys} />
      <Section
        title="Connect an agent"
        description={
          <>
            <p>
              In Claude, open Settings › Connectors, add a custom connector and paste the address.
              It then works in every Claude app you&apos;re signed in to.
            </p>
            <p>For other agents, add the address as a remote MCP server.</p>
          </>
        }
      >
        <Panel>
          <CopyField label="Connector address" value={connectorUrl} />
        </Panel>
      </Section>
      {assistants.length === 0 ? null : <Connected assistants={assistants} />}
      <Keys
        description="An agent that can’t open a sign-in page connects with a key instead, sent as a bearer token. It can read and change everything in the vault."
        keys={keys}
        kind="vault"
        title="Agent keys"
        nameLabel="Name of the agent"
        placeholder="e.g. Nightly script"
      />
    </>
  );
};
