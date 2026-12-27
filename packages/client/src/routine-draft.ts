import type { RoutineRow, RoutineWhen } from "@repo/contract/workspace/routines";

import type { RoutinePreset } from "./routine-presets.ts";

export const WHEN_KINDS = [
  { label: "On a schedule", value: "daily" },
  { label: "Every few hours", value: "every" },
] as const;

type WhenKind = (typeof WHEN_KINDS)[number]["value"];

/** A routine being written: both kinds of schedule at once, so switching back keeps the other. */
export interface RoutineDraft {
  readonly id: string;
  readonly name: string;
  readonly instruction: string;
  readonly kind: WhenKind;
  readonly days: readonly string[];
  readonly time: string;
  readonly hours: number;
}

export const routineDraftOf = (
  from: Pick<RoutineRow, "instruction" | "name" | "when">,
  id: string,
) =>
  ({
    days:
      from.when.kind === "daily" ? from.when.days.map(String) : ["0", "1", "2", "3", "4", "5", "6"],
    hours: from.when.kind === "every" ? from.when.hours : 6,
    id,
    instruction: from.instruction,
    kind: from.when.kind,
    name: from.name,
    time: from.when.kind === "daily" ? from.when.time : "09:00",
  }) satisfies RoutineDraft;

export const BLANK_ROUTINE: RoutinePreset = {
  instruction: "",
  name: "",
  when: { days: [1], kind: "daily", time: "09:00" },
};

export const whenOf = (draft: RoutineDraft) =>
  (draft.kind === "daily"
    ? { days: draft.days.map(Number), kind: draft.kind, time: draft.time }
    : { hours: draft.hours, kind: draft.kind }) satisfies RoutineWhen;

export const routineReady = (draft: RoutineDraft) =>
  draft.name.trim() !== "" &&
  draft.instruction.trim() !== "" &&
  (draft.kind !== "daily" || (draft.days.length > 0 && draft.time !== ""));
