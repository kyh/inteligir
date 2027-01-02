"use client";

import { refusalText } from "@repo/contract/client/orpc-error";
import type { WorkflowRun } from "@repo/contract/workflows/workflows-schema";
import type { WorkflowGraph } from "@repo/contract/workflows/workflow-graph";
import { alertDialog } from "@repo/ui/components/alert-dialog";
import { toast } from "@repo/ui/components/sonner";
import { Button } from "@repo/ui/components/ui/button";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import Link from "next/link";

import { Panel, Row } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { noteAddress } from "#/lib/note-address.ts";
import { timeAgo } from "#/lib/time-ago.ts";
import { deedWords, KIND_WORDS, STATE_WORDS } from "#/lib/workflow-words.ts";
import { orpc } from "#/orpc/browser.ts";
import { throwPermanentError } from "#/orpc/throw-permanent-error.ts";
import { useVaultRefresh } from "./use-vault-change.ts";

const RUNNING_READ_MS = 2000;

const ANSWERS = { no: "No.", yes: "Yes." } as const;

const isGoing = ({ state }: WorkflowRun) => state === "running" || state === "waiting";

const UndoRun = ({ run }: { run: WorkflowRun }) => {
  const refresh = useVaultRefresh();

  const undo = useMutation(
    orpc.workflows.undo.mutationOptions({
      onError: (error) => {
        toast.error(refusalText(error, "This run couldn't be undone. Try again."));
      },
      onSettled: refresh,
      onSuccess: ({ kept }) => {
        if (kept.length > 0) {
          toast.error(`Left as they are, because they changed since: ${kept.join(", ")}`);
        }
      },
    }),
  );

  return (
    <Button
      className="-mr-3"
      size="compact"
      variant="ghost"
      aria-label={`Undo the run on ${run.event?.title ?? "something"}`}
      onClick={() => {
        alertDialog.confirm({
          confirmLabel: "Undo",
          description: "The notes go back to how they were. Those that changed since stay.",
          onConfirm: async () => {
            await undo.mutateAsync({ id: run.id });
          },
          title: "Undo this run?",
        });
      }}
    >
      Undo
    </Button>
  );
};

const RunRow = ({ graph, run }: { graph: WorkflowGraph; run: WorkflowRun }) => {
  const { at, event, isTrial, problem, state, steps } = run;
  const title = event?.title ?? "Something a while ago";
  const path = event?.path ?? null;

  const hasChanged = steps.some(({ deeds }) => deeds.length > 0);

  return (
    <Row
      label={
        path === null ? (
          title
        ) : (
          <Link href={noteAddress(path)} className="underline-offset-4 hover:underline">
            {title}
          </Link>
        )
      }
      hint={
        <>
          <p>
            {isTrial ? "Trial. " : ""}
            {STATE_WORDS[state]} · {timeAgo(at)}
          </p>
          {steps.map(({ answer, deeds, said, stepId }) => {
            const kind = graph.steps.find(({ id }) => id === stepId)?.kind;

            return (
              <div key={stepId}>
                <p>
                  {kind === undefined ? null : `${KIND_WORDS[kind]}: `}
                  {answer === null ? null : `${ANSWERS[answer]} `}
                  {said}
                </p>
                {deeds.map((deed) => (
                  <p key={`${deed.did} ${deed.path}`}>{deedWords(deed, isTrial)}</p>
                ))}
              </div>
            );
          })}
          {problem === null ? null : <p className="text-destructive">{problem}</p>}
        </>
      }
      action={
        hasChanged && !isTrial && (state === "done" || state === "failed") ? (
          <UndoRun run={run} />
        ) : undefined
      }
    />
  );
};

export const WorkflowRuns = ({ graph, id }: { graph: WorkflowGraph; id: string }) => {
  const { data } = throwPermanentError(
    useSuspenseQuery(
      orpc.workflows.runs.queryOptions({
        input: { id },
        refetchInterval: ({ state }) =>
          state.data?.runs.some(isGoing) === true ? RUNNING_READ_MS : false,
      }),
    ),
  );

  return (
    <Section
      title="Runs"
      description={<p>Kept for 30 days. Until then you can undo what a run changed.</p>}
    >
      {data.runs.length === 0 ? (
        <p className="text-muted-foreground">It hasn’t run yet.</p>
      ) : (
        <Panel>
          {data.runs.map((run) => (
            <RunRow key={run.id} graph={graph} run={run} />
          ))}
        </Panel>
      )}
    </Section>
  );
};
