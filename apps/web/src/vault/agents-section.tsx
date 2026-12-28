import type { SyncMode, VaultOverview } from "@repo/contract/rpc/vault-contract";
import { Button } from "@repo/ui/components/button";
import { useMutation } from "@tanstack/react-query";

import { Row, Section } from "#/components/section.tsx";
import { relativeTimeLabel, useNow } from "#/lib/relative-time.ts";

import { AddressRow } from "./address-row.tsx";
import { Keys } from "./keys.tsx";
import { useChange, useVaultCalls } from "./vault-calls.ts";

export const AgentsSection = ({
  mode,
  overview,
}: {
  mode: SyncMode;
  overview: Pick<VaultOverview, "assistants" | "connectorUrl" | "keys">;
}) => {
  const calls = useVaultCalls();
  const nowMs = useNow();

  const disconnect = useMutation(
    calls.assistants.disconnect.mutationOptions(useChange("It couldn't be disconnected.")),
  );

  return (
    <Section id="agents" title="Claude and other agents">
      <AddressRow
        label="Connector address"
        primary
        description={
          <>
            In Claude, open Settings › Connectors, add a custom connector and paste this. It then
            works in every Claude app you&apos;re signed in to. Other agents take it as a remote MCP
            server.
            {mode === "two-way" ? null : " They only read until two-way sync is on."}
          </>
        }
        value={overview.connectorUrl}
      />
      {overview.assistants.map((assistant) => (
        <Row
          key={assistant.id}
          label={assistant.name}
          description={`${assistant.canChange ? "Reads and changes notes" : "Only reads"}. Connected ${relativeTimeLabel(assistant.connectedAt, nowMs, { inSentence: true })}.`}
        >
          <Button
            variant="ghost"
            aria-label={`Disconnect ${assistant.name}`}
            disabled={disconnect.isPending && disconnect.variables.id === assistant.id}
            onClick={() => {
              disconnect.mutate({ id: assistant.id });
            }}
          >
            Disconnect
          </Button>
        </Row>
      ))}
      <Keys
        keys={overview.keys}
        kind="vault"
        placeholder="Which agent, such as Nightly script"
        what="An agent that can't open a sign-in page connects with a key instead, sent as a bearer token. It can read and change everything in the vault."
      />
    </Section>
  );
};
