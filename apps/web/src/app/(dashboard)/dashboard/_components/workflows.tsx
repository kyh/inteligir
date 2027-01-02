"use client";

import { refusalText } from "@repo/contract/client/orpc-error";
import { WORKFLOWS_PATH } from "@repo/contract/paths";
import type { WorkflowSummary } from "@repo/contract/workflows/workflows-schema";
import { toast } from "@repo/ui/components/sonner";
import { Button } from "@repo/ui/components/ui/button";
import { Switch } from "@repo/ui/components/ui/switch";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Panel, Row } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { timeAgo } from "#/lib/time-ago.ts";
import { newName, STARTERS } from "#/lib/workflow-starters.ts";
import { STATE_WORDS, stepName } from "#/lib/workflow-words.ts";
import { orpc } from "#/orpc/browser.ts";
import { throwPermanentError } from "#/orpc/throw-permanent-error.ts";
import { useVaultChange, useVaultRefresh } from "./use-vault-change.ts";

const addressOf = (id: string) => `${WORKFLOWS_PATH}/${id}`;

const WorkflowRow = ({ workflow }: { workflow: WorkflowSummary }) => {
  const { id, isOn, lastRun, name, problem, trigger } = workflow;

  const turn = useMutation(
    orpc.workflows.turn.mutationOptions(useVaultChange(`${name} couldn't be turned. Try again.`)),
  );

  return (
    <Row
      label={
        <Link href={addressOf(id)} className="underline-offset-4 hover:underline">
          {name}
        </Link>
      }
      hint={
        <>
          <p>{stepName(trigger)}</p>
          <p>
            {lastRun === null
              ? "Hasn’t run yet"
              : `Last run ${timeAgo(lastRun.at)}: ${STATE_WORDS[lastRun.state].toLowerCase()}`}
          </p>
          {problem === null ? null : <p className="text-destructive">{problem}</p>}
        </>
      }
      action={
        <Switch
          aria-label={`${name} is on`}
          label={isOn ? "On" : "Off"}
          checked={isOn}
          disabled={turn.isPending}
          onToggle={() => {
            turn.mutate({ id, on: !isOn });
          }}
        />
      }
    />
  );
};

const NewWorkflow = ({ taken }: { taken: readonly string[] }) => {
  const router = useRouter();
  const refresh = useVaultRefresh();

  const create = useMutation(
    orpc.workflows.create.mutationOptions({
      onError: (error) => {
        toast.error(refusalText(error, "The workflow couldn't be made. Try again."));
      },
      onSuccess: async ({ id }) => {
        router.push(addressOf(id));
        await refresh();
      },
    }),
  );

  return (
    <Section
      title="New workflow"
      description={<p>Start from one of these, and change it as you like.</p>}
    >
      <Panel>
        {STARTERS.map(({ graph, hint, label, name }) => (
          <Row
            key={name}
            label={label ?? name}
            hint={hint}
            action={
              <Button
                size="compact"
                variant="tertiary"
                aria-label={`Use ${label ?? name}`}
                disabled={create.isPending}
                loading={create.isPending && create.variables.graph === graph}
                onClick={() => {
                  create.mutate({ graph, name: newName(name, taken) });
                }}
              >
                Use
              </Button>
            }
          />
        ))}
      </Panel>
    </Section>
  );
};

const dollars = (amount: number) =>
  amount.toLocaleString("en", { currency: "USD", style: "currency" });

export const Workflows = () => {
  const { data } = throwPermanentError(useSuspenseQuery(orpc.workflows.list.queryOptions()));
  const { spending, workflows } = data;

  return (
    <>
      {workflows.length === 0 ? null : (
        <Section title="Your workflows">
          <Panel>
            {workflows.map((workflow) => (
              <WorkflowRow key={workflow.id} workflow={workflow} />
            ))}
          </Panel>
        </Section>
      )}
      <NewWorkflow taken={workflows.map(({ name }) => name)} />
      <Section title="AI this month">
        <Panel>
          <Row
            label={`${dollars(spending.spent)} of ${dollars(spending.limit)}`}
            hint="Ask and Do steps use Claude, which reads what came in and the folders you chose. At the limit they stop until next month."
          />
        </Panel>
      </Section>
    </>
  );
};
