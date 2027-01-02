"use client";

import { useEffect, useId, useState } from "react";
import { refusalText } from "@repo/contract/client/orpc-error";
import { WORKFLOWS_PATH } from "@repo/contract/paths";
import { STEPS_MAX, triggerOf, unready } from "@repo/contract/workflows/workflow-graph";
import type { WorkflowGraph } from "@repo/contract/workflows/workflow-graph";
import type { Workflow } from "@repo/contract/workflows/workflows-schema";
import { alertDialog } from "@repo/ui/components/alert-dialog";
import { toast } from "@repo/ui/components/sonner";
import { Button } from "@repo/ui/components/ui/button";
import { Field, FieldLabel } from "@repo/ui/components/ui/field";
import { Input } from "@repo/ui/components/ui/input";
import { Switch } from "@repo/ui/components/ui/switch";
import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { addStep } from "#/lib/workflow-canvas.ts";
import { LAST_WORDS } from "#/lib/workflow-words.ts";
import { orpc } from "#/orpc/browser.ts";
import { useOverview } from "./use-overview.ts";
import { useVaultRefresh } from "./use-vault-change.ts";
import { Waiting } from "./waiting.tsx";
import { WorkflowCanvas } from "./workflow-canvas.tsx";
import { WorkflowRuns } from "./workflow-runs.tsx";
import { StepEditor } from "./workflow-step.tsx";

const NEW_STEPS = [
  { kind: "do", label: "Do something" },
  { kind: "ask", label: "Ask a question" },
  { kind: "words", label: "Look for words" },
] as const;

const useLeaveWarning = (isChanged: boolean) => {
  useEffect(() => {
    const ask = (event: BeforeUnloadEvent) => {
      if (isChanged) {
        event.preventDefault();
      }
    };

    window.addEventListener("beforeunload", ask);

    return () => {
      window.removeEventListener("beforeunload", ask);
    };
  }, [isChanged]);
};

const AddSteps = ({
  after,
  graph,
  onAdd,
}: {
  after: string;
  graph: WorkflowGraph;
  onAdd: (graph: WorkflowGraph, id: string) => void;
}) => (
  <fieldset aria-label="Add a step" className="flex flex-wrap items-center gap-2">
    <span className="text-muted-foreground">Add a step:</span>
    {NEW_STEPS.map(({ kind, label }) => (
      <Button
        key={kind}
        size="compact"
        variant="tertiary"
        disabled={graph.steps.length >= STEPS_MAX}
        onClick={() => {
          const id = crypto.randomUUID();
          onAdd(addStep(graph, { after, id, kind }), id);
        }}
      >
        {label}
      </Button>
    ))}
  </fieldset>
);

const DeleteWorkflow = ({ id, name }: Pick<Workflow, "id" | "name">) => {
  const refresh = useVaultRefresh();
  const router = useRouter();

  const remove = useMutation(
    orpc.workflows.delete.mutationOptions({
      onError: (error) => {
        toast.error(refusalText(error, "The workflow couldn't be deleted. Try again."));
      },
      onSuccess: async () => {
        router.push(WORKFLOWS_PATH);
        await refresh();
      },
    }),
  );

  return (
    <Button
      variant="ghost"
      onClick={() => {
        alertDialog.confirm({
          confirmLabel: "Delete",
          description:
            "Its runs go with it, and can't be undone after. The notes stay as they are now.",
          destructive: true,
          onConfirm: async () => {
            await remove.mutateAsync({ id });
          },
          title: `Delete “${name}”?`,
        });
      }}
    >
      Delete
    </Button>
  );
};

const Editor = ({ workflow }: { workflow: Workflow }) => {
  const { id, isOn, problem } = workflow;
  const nameId = useId();
  const overview = useOverview();
  const refresh = useVaultRefresh();
  const [draft, setDraft] = useState({ graph: workflow.graph, name: workflow.name });
  const [saved, setSaved] = useState(draft);
  const [picked, setPicked] = useState(draft.graph.steps[0]?.id ?? "");
  const { graph, name } = draft;
  const step = graph.steps.find((candidate) => candidate.id === picked) ?? graph.steps[0];
  const isChanged = draft !== saved;
  const missing = unready(graph);

  const setGraph = (next: WorkflowGraph) => {
    setDraft((before) => ({ ...before, graph: next }));
  };

  const act = useMutation({
    mutationFn: async (then: "nothing" | "try" | "turn") => {
      if (isChanged) {
        await orpc.workflows.save.call({ id, ...draft });
        setSaved(draft);
      }

      if (then === "turn") {
        await orpc.workflows.turn.call({ id, on: !isOn });
      } else if (then === "try") {
        await orpc.workflows.try.call({ id });
      }
    },
    onError: (error) => {
      toast.error(refusalText(error, "That didn't work. Try again."));
    },
    onSettled: refresh,
  });

  useLeaveWarning(isChanged);

  return (
    <>
      <header className="space-y-4">
        <p className="text-muted-foreground">
          <Link href={WORKFLOWS_PATH} className="hover:text-foreground">
            ← Workflows
          </Link>
        </p>
        <h1 className="sr-only">{name}</h1>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Field className="min-w-0 flex-1 basis-48">
            <FieldLabel htmlFor={nameId}>Name</FieldLabel>
            <Input
              id={nameId}
              maxLength={80}
              value={name}
              onChange={(event) => {
                setDraft({ ...draft, name: event.target.value });
              }}
            />
          </Field>
          <Switch
            label={isOn ? "On" : "Off"}
            checked={isOn}
            disabled={act.isPending || (!isOn && missing !== null)}
            onToggle={() => {
              act.mutate("turn");
            }}
          />
        </div>
        {missing === null ? null : (
          <p className="text-muted-foreground">Before you can turn it on: {missing}</p>
        )}
        {problem === null ? null : (
          <p role="alert" className="text-destructive">
            {problem}
          </p>
        )}
      </header>
      <div className="flex flex-col gap-3">
        <p className="text-muted-foreground">
          Pick a step to change it below. A new step goes after the one you picked. Drag from a dot
          to another step to connect them.
        </p>
        <WorkflowCanvas
          graph={graph}
          selected={step?.id ?? ""}
          onChange={setGraph}
          onSelect={setPicked}
        />
        <AddSteps
          after={step?.id ?? ""}
          graph={graph}
          onAdd={(next, added) => {
            setGraph(next);
            setPicked(added);
          }}
        />
      </div>
      {step === undefined ? null : (
        <StepEditor
          key={step.id}
          graph={graph}
          hooks={overview.keys.filter(({ kind }) => kind === "hook")}
          step={step}
          onChange={setGraph}
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={!isChanged}
          loading={act.isPending && act.variables === "nothing"}
          onClick={() => {
            act.mutate("nothing");
          }}
        >
          {isChanged ? "Save" : "Saved"}
        </Button>
        <Button
          variant="tertiary"
          disabled={act.isPending || missing !== null}
          onClick={() => {
            act.mutate("try");
          }}
        >
          Try it
        </Button>
        <DeleteWorkflow id={id} name={saved.name} />
        <p className="text-caption text-muted-foreground basis-full">
          Try it on {LAST_WORDS[triggerOf(graph).source]}: it says what it would do and changes
          nothing.
        </p>
      </div>
      <WorkflowRuns graph={graph} id={id} />
    </>
  );
};

export const OpenWorkflow = ({ id }: { id: string }) => {
  const { data, error, isPending } = useQuery(orpc.workflows.read.queryOptions({ input: { id } }));

  if (isPending) {
    return <Waiting>Opening</Waiting>;
  }

  return data === undefined ? (
    <p role="alert">{refusalText(error, "This workflow couldn’t be opened. Try again.")}</p>
  ) : (
    <Editor workflow={data} />
  );
};
