import {
  ROUTINE_EVERY_HOURS_MAX,
  ROUTINE_INSTRUCTION_MAX,
  ROUTINE_NAME_MAX,
} from "@repo/contract/library/routines";
import type { RoutineRow, RoutineWhen } from "@repo/contract/library/routines";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import { Button } from "@repo/ui/components/button";
import { confirm } from "@repo/ui/components/confirm-dialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@repo/ui/components/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import { Input } from "@repo/ui/components/input";
import { toast } from "@repo/ui/components/sonner";
import { Switch } from "@repo/ui/components/switch";
import { Textarea } from "@repo/ui/components/textarea";
import { ToggleChip, ToggleGroup } from "@repo/ui/components/toggle-group";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DotsHorizontal as MoreIcon, Plus as PlusIcon } from "@untitledui/icons";
import { useState } from "react";

import { usePageLibrary } from "../cloud/library-context.tsx";
import { CellAnswer } from "../cloud/needs-connection.tsx";
import { newId } from "../cloud/new-id.ts";
import { libraryGoes } from "../library-history.ts";
import { useNow } from "../relative-time.ts";
import { ChoiceRow, Row, Section } from "./settings-chrome.tsx";
import { ROUTINE_PRESETS } from "./routine-presets.ts";
import type { RoutinePreset } from "./routine-presets.ts";
import { DAY_NAMES, routineSentence } from "./routine-sentence.ts";

const ROUTINES_FRESH_MS = 30_000;

const WHEN_KINDS = [
  { label: "On a schedule", value: "daily" },
  { label: "Every few hours", value: "every" },
  { label: "On new saves", value: "newSaves" },
] as const;

type WhenKind = (typeof WHEN_KINDS)[number]["value"];

const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

interface Draft {
  readonly id: string;
  readonly name: string;
  readonly instruction: string;
  readonly kind: WhenKind;
  readonly days: readonly string[];
  readonly time: string;
  readonly hours: number;
}

const draftOf = (from: Pick<RoutineRow, "instruction" | "name" | "when"> & { id?: string }) =>
  ({
    days:
      from.when.kind === "daily" ? from.when.days.map(String) : ["0", "1", "2", "3", "4", "5", "6"],
    hours: from.when.kind === "every" ? from.when.hours : 6,
    id: from.id ?? newId(),
    instruction: from.instruction,
    kind: from.when.kind,
    name: from.name,
    time: from.when.kind === "daily" ? from.when.time : "09:00",
  }) satisfies Draft;

const BLANK: RoutinePreset = {
  instruction: "",
  name: "",
  when: { days: [1], kind: "daily", time: "09:00" },
};

const whenOf = (draft: Draft) => {
  switch (draft.kind) {
    case "daily": {
      return {
        days: draft.days.map(Number),
        kind: "daily",
        time: draft.time,
      } satisfies RoutineWhen;
    }

    case "every": {
      return { hours: draft.hours, kind: "every" } satisfies RoutineWhen;
    }

    case "newSaves": {
      return { kind: "newSaves" } satisfies RoutineWhen;
    }

    default: {
      throw new Error(`unexpected ${String(draft.kind satisfies never)}`);
    }
  }
};

const ready = (draft: Draft) =>
  draft.name.trim() !== "" &&
  draft.instruction.trim() !== "" &&
  (draft.kind !== "daily" || (draft.days.length > 0 && draft.time !== ""));

const useRoutineWrites = () => {
  const { orpc } = usePageLibrary().wire;
  const queryClient = useQueryClient();

  const refreshed = async () => {
    await queryClient.invalidateQueries({ queryKey: orpc.library.routines.key() });
  };

  return { orpc, refreshed };
};

const WhenFields = ({ draft, onChange }: { draft: Draft; onChange: (next: Draft) => void }) => {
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

  if (draft.kind === "every") {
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
  }

  return (
    <p className="m-0 text-caption text-muted-foreground">
      Runs a minute or two after you save links, pages or files, with the new saves handed to it.
    </p>
  );
};

const RoutineEditor = ({ initial, onSaved }: { initial: Draft; onSaved: () => void }) => {
  const { orpc, refreshed } = useRoutineWrites();
  const [draft, setDraft] = useState(initial);

  const save = useMutation(
    orpc.library.routines.save.mutationOptions({
      onError: (cause) => {
        toast.error(refusalText(cause, "The routine couldn't be saved."));
      },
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
          opId: newId(),
          routine: {
            id: draft.id,
            instruction: draft.instruction,
            name: draft.name,
            timeZone: deviceZone(),
            when: whenOf(draft),
          },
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
      <Button type="submit" className="self-end" disabled={!ready(draft) || save.isPending}>
        Save routine
      </Button>
    </form>
  );
};

const RoutineDialog = ({
  draft,
  onClose,
}: {
  draft: { readonly value: Draft; readonly editing: boolean } | null;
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
  const { workspace } = usePageLibrary();
  const { orpc, refreshed } = useRoutineWrites();

  const setPaused = useMutation(
    orpc.library.routines.setPaused.mutationOptions({
      onError: (cause) => {
        toast.error(refusalText(cause, "The routine couldn't be switched."));
      },
      onSuccess: refreshed,
    }),
  );

  const run = useMutation(
    orpc.library.routines.run.mutationOptions({
      onError: (cause) => {
        toast.error(refusalText(cause, "The routine couldn't be started."));
      },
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
    orpc.library.routines.remove.mutationOptions({
      onError: (cause) => {
        toast.error(refusalText(cause, "The routine couldn't be deleted."));
      },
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
    <Row label={routine.name} description={routineSentence(routine, nowMs, deviceZone())}>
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
                  libraryGoes.closeSettings();
                  workspace.compose({ kind: "chose", threadId: lastThread });
                  workspace.revealPanel("agent");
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
  const { orpc } = usePageLibrary().wire;
  const nowMs = useNow();

  const routines = useQuery(
    orpc.library.routines.list.queryOptions({ staleTime: ROUTINES_FRESH_MS }),
  );

  const [draft, setDraft] = useState<{ value: Draft; editing: boolean } | null>(null);

  const startFrom = (preset: RoutinePreset) => {
    setDraft({ editing: false, value: draftOf(preset) });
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
            startFrom(BLANK);
          }}
        >
          <PlusIcon />
          New routine
        </Button>
      </Row>
      <CellAnswer query={routines} failed="Your routines couldn't be read.">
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
                  setDraft({ editing: true, value: draftOf(routine) });
                }}
              />
            ))
          )
        }
      </CellAnswer>
      <RoutineDialog
        draft={draft}
        onClose={() => {
          setDraft(null);
        }}
      />
    </Section>
  );
};
