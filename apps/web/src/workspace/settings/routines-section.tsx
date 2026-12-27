import { showRefusal } from "../cloud/show-refusal.ts";
import { deviceTimeZone } from "@repo/client/agent-send";
import {
  BLANK_ROUTINE,
  routineDraftOf,
  routineReady,
  WHEN_KINDS,
  whenOf,
} from "@repo/client/routine-draft";
import type { RoutineDraft } from "@repo/client/routine-draft";
import { ROUTINE_PRESETS } from "@repo/client/routine-presets";
import type { RoutinePreset } from "@repo/client/routine-presets";
import { DAY_NAMES, routineSentence } from "@repo/client/routine-sentence";
import {
  ROUTINE_EVERY_HOURS_MAX,
  ROUTINE_INSTRUCTION_MAX,
  ROUTINE_NAME_MAX,
} from "@repo/contract/workspace/routines";
import type { RoutineRow } from "@repo/contract/workspace/routines";
import { Button } from "@repo/ui/components/button";
import { confirm } from "@repo/ui/lib/confirm";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@repo/ui/components/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import { Input } from "@repo/ui/components/input";
import { toast } from "@repo/ui/lib/toast";
import { Switch } from "@repo/ui/components/switch";
import { Textarea } from "@repo/ui/components/textarea";
import { ToggleChip, ToggleGroup } from "@repo/ui/components/toggle-group";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DotsHorizontal as MoreIcon, Plus as PlusIcon } from "@untitledui/icons";
import { useState } from "react";

import { usePageWorkspace } from "../cloud/workspace-context.tsx";
import { WorkspaceAnswer } from "../cloud/needs-connection.tsx";
import { newId } from "../cloud/new-id.ts";
import { workspaceGoes } from "../workspace-history.ts";
import { useNow } from "../use-now.ts";
import { ChoiceRow, Row, Section } from "./settings-chrome.tsx";

const ROUTINES_FRESH_MS = 30_000;

const useRoutineWrites = () => {
  const { orpc } = usePageWorkspace().wire;
  const queryClient = useQueryClient();

  const refreshed = async () => {
    await queryClient.invalidateQueries({ queryKey: orpc.workspace.routines.key() });
  };

  return { orpc, refreshed };
};

const WhenFields = ({
  draft,
  onChange,
}: {
  draft: RoutineDraft;
  onChange: (next: RoutineDraft) => void;
}) => {
  if (draft.kind === "daily") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup
          aria-label="Days"
          multiple
          value={[...draft.days]}
          onValueChange={(days) => {
            onChange({ ...draft, days });
          }}
        >
          {DAY_NAMES.map((day, index) => (
            <ToggleChip key={day} value={String(index)} aria-label={day}>
              {day.slice(0, 3)}
            </ToggleChip>
          ))}
        </ToggleGroup>
        <Input
          aria-label="Time"
          type="time"
          className="w-32"
          value={draft.time}
          onChange={(event) => {
            onChange({ ...draft, time: event.target.value });
          }}
        />
      </div>
    );
  }

  return (
    <label className="flex items-center gap-2 text-body">
      Every
      <Input
        aria-label="Hours between runs"
        type="number"
        className="w-20"
        min={1}
        max={ROUTINE_EVERY_HOURS_MAX}
        value={draft.hours}
        onChange={(event) => {
          const hours = Math.round(Number(event.target.value));
          onChange({ ...draft, hours: Math.min(ROUTINE_EVERY_HOURS_MAX, Math.max(1, hours)) });
        }}
      />
      hours
    </label>
  );
};

const RoutineEditor = ({ initial, onSaved }: { initial: RoutineDraft; onSaved: () => void }) => {
  const { orpc, refreshed } = useRoutineWrites();
  const [draft, setDraft] = useState(initial);

  const save = useMutation(
    orpc.workspace.routines.save.mutationOptions({
      onError: showRefusal("The routine couldn't be saved."),
      onSuccess: async () => {
        await refreshed();
        onSaved();
      },
    }),
  );

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({
          id: draft.id,
          instruction: draft.instruction,
          name: draft.name,
          opId: newId(),
          timeZone: deviceTimeZone(),
          when: whenOf(draft),
        });
      }}
    >
      <label className="flex flex-col gap-1.5 text-body">
        Name
        <Input
          aria-label="Name"
          maxLength={ROUTINE_NAME_MAX}
          placeholder="Weekly recap"
          value={draft.name}
          onChange={(event) => {
            setDraft({ ...draft, name: event.target.value });
          }}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-body">
        What the agent does
        <Textarea
          aria-label="What the agent does"
          className="min-h-36"
          maxLength={ROUTINE_INSTRUCTION_MAX}
          placeholder="Write it as you would to a person."
          value={draft.instruction}
          onChange={(event) => {
            setDraft({ ...draft, instruction: event.target.value });
          }}
        />
      </label>
      <div className="flex flex-col gap-2">
        <span className="text-body">When</span>
        <ChoiceRow
          label="When it runs"
          options={WHEN_KINDS}
          value={draft.kind}
          onChange={(kind) => {
            setDraft({ ...draft, kind });
          }}
        />
        <WhenFields draft={draft} onChange={setDraft} />
      </div>
      <Button type="submit" className="self-end" disabled={!routineReady(draft) || save.isPending}>
        Save routine
      </Button>
    </form>
  );
};

const RoutineDialog = ({
  draft,
  onClose,
}: {
  draft: { readonly value: RoutineDraft; readonly editing: boolean } | null;
  onClose: () => void;
}) => (
  <Dialog
    open={draft !== null}
    onOpenChange={(open) => {
      if (!open) {
        onClose();
      }
    }}
  >
    <DialogContent className="max-w-xl">
      <DialogTitle>{draft?.editing === true ? "Edit routine" : "New routine"}</DialogTitle>
      <DialogDescription>
        The agent runs it on its own, each run a conversation you can read and undo.
      </DialogDescription>
      {draft === null ? null : (
        <RoutineEditor key={draft.value.id} initial={draft.value} onSaved={onClose} />
      )}
    </DialogContent>
  </Dialog>
);

const RoutineItem = ({
  routine,
  nowMs,
  onEdit,
}: {
  routine: RoutineRow;
  nowMs: number;
  onEdit: () => void;
}) => {
  const { frame } = usePageWorkspace();
  const { orpc, refreshed } = useRoutineWrites();

  const setPaused = useMutation(
    orpc.workspace.routines.setPaused.mutationOptions({
      onError: showRefusal("The routine couldn't be switched."),
      onSuccess: refreshed,
    }),
  );

  const run = useMutation(
    orpc.workspace.routines.run.mutationOptions({
      onError: showRefusal("The routine couldn't be started."),
      onSuccess: async (outcome) => {
        await refreshed();

        if (outcome.status === "failed") {
          toast.error(outcome.error ?? "The routine couldn't be started.");

          return;
        }

        toast.success("Started. Its conversation is in the agent panel.");
      },
    }),
  );

  const remove = useMutation(
    orpc.workspace.routines.remove.mutationOptions({
      onError: showRefusal("The routine couldn't be deleted."),
      onSuccess: refreshed,
    }),
  );

  const askRemove = async () => {
    const sure = await confirm({
      confirmLabel: "Delete",
      body: "Its past conversations stay in the agent panel.",
      destructive: true,
      title: `Delete “${routine.name}”?`,
    });

    if (sure) {
      remove.mutate({ id: routine.id, opId: newId() });
    }
  };

  const lastThread = routine.lastRun?.threadId ?? null;
  const asked = setPaused.isPending ? setPaused.variables.paused : null;

  return (
    <Row label={routine.name} description={routineSentence(routine, nowMs, deviceTimeZone())}>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          disabled={run.isPending}
          onClick={() => {
            run.mutate({ id: routine.id, opId: newId() });
          }}
        >
          Run now
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon" aria-label={`More for ${routine.name}`} />}
          >
            <MoreIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onEdit}>Edit…</DropdownMenuItem>
            <DropdownMenuItem
              disabled={lastThread === null}
              onClick={() => {
                if (lastThread !== null) {
                  workspaceGoes.closeSettings();
                  frame.compose({ kind: "chose", threadId: lastThread });
                  frame.revealPanel("agent");
                }
              }}
            >
              Open last run
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => {
                void askRemove();
              }}
            >
              Delete…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="-mr-2.5 flex">
          <Switch
            aria-label={`Run ${routine.name}`}
            checked={!(asked ?? routine.paused)}
            disabled={setPaused.isPending}
            onCheckedChange={(on) => {
              setPaused.mutate({ id: routine.id, opId: newId(), paused: !on });
            }}
          />
        </span>
      </div>
    </Row>
  );
};

const Suggestions = ({ onPick }: { onPick: (preset: RoutinePreset) => void }) => (
  <Row label="Start from one of these" stacked>
    <ul className="m-0 flex list-none flex-col p-0" aria-label="Suggested routines">
      {ROUTINE_PRESETS.map((preset) => (
        <li key={preset.name} className="flex min-h-9 items-center gap-2">
          <span className="truncate">{preset.name}</span>
          <Button
            variant="ghost"
            className="ml-auto"
            aria-label={`Add ${preset.name}`}
            onClick={() => {
              onPick(preset);
            }}
          >
            Add…
          </Button>
        </li>
      ))}
    </ul>
  </Row>
);

export const RoutinesSection = () => {
  const { orpc } = usePageWorkspace().wire;
  const nowMs = useNow();

  const routines = useQuery(
    orpc.workspace.routines.list.queryOptions({ staleTime: ROUTINES_FRESH_MS }),
  );

  const [draft, setDraft] = useState<{ value: RoutineDraft; editing: boolean } | null>(null);

  const startFrom = (preset: RoutinePreset) => {
    setDraft({ editing: false, value: routineDraftOf(preset, newId()) });
  };

  return (
    <Section id="routines" title="Routines">
      <Row
        label="Let the agent work on its own"
        description="Instructions the agent carries out on its own, on a schedule or as you save. Each run is a conversation you can read and undo."
      >
        <Button
          variant="secondary"
          onClick={() => {
            startFrom(BLANK_ROUTINE);
          }}
        >
          <PlusIcon />
          New routine
        </Button>
      </Row>
      <WorkspaceAnswer query={routines} failed="Your routines couldn't be read.">
        {(data) =>
          data.routines.length === 0 ? (
            <Suggestions onPick={startFrom} />
          ) : (
            data.routines.map((routine) => (
              <RoutineItem
                key={routine.id}
                routine={routine}
                nowMs={nowMs}
                onEdit={() => {
                  setDraft({ editing: true, value: routineDraftOf(routine, routine.id) });
                }}
              />
            ))
          )
        }
      </WorkspaceAnswer>
      <RoutineDialog
        draft={draft}
        onClose={() => {
          setDraft(null);
        }}
      />
    </Section>
  );
};
