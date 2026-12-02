import type { RoutineRow, RoutineWhen } from "@repo/contract/library/routines";

import { relativeTimeLabel } from "../relative-time.ts";

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKEND = [0, 6];

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const sameDays = (days: readonly number[], set: readonly number[]) =>
  days.length === set.length && set.every((day) => days.includes(day));

const clockLabel = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  const half = hours < 12 ? "AM" : "PM";
  const hour = hours % 12 === 0 ? 12 : hours % 12;

  return `${String(hour)}:${String(minutes).padStart(2, "0")} ${half}`;
};

const daysLabel = (days: readonly number[]) => {
  if (sameDays(days, EVERY_DAY)) {
    return "Every day";
  }

  if (sameDays(days, WEEKDAYS)) {
    return "Weekdays";
  }

  if (sameDays(days, WEEKEND)) {
    return "Weekends";
  }

  const sorted = [...days].toSorted((a, b) => a - b);

  if (sorted.length === 1) {
    return `${DAY_NAMES[sorted[0] ?? 0]}s`;
  }

  return sorted.map((day) => DAY_NAMES[day]?.slice(0, 3)).join(", ");
};

export const whenSentence = (when: RoutineWhen) => {
  switch (when.kind) {
    case "daily": {
      return `${daysLabel(when.days)} at ${clockLabel(when.time)}`;
    }

    case "every": {
      return when.hours === 1 ? "Every hour" : `Every ${String(when.hours)} hours`;
    }

    case "newSaves": {
      return "When you save something new";
    }

    default: {
      throw new Error(`unexpected ${String(when satisfies never)}`);
    }
  }
};

export const routineSentence = (
  routine: Pick<RoutineRow, "lastRun" | "paused" | "timeZone" | "when">,
  nowMs: number,
  deviceZone: string,
) => {
  const zone =
    routine.when.kind === "daily" && routine.timeZone !== deviceZone
      ? ` (${routine.timeZone})`
      : "";

  const schedule = routine.paused ? "Paused" : `${whenSentence(routine.when)}${zone}`;
  const { lastRun } = routine;

  if (lastRun === null) {
    return `${schedule}. Hasn't run yet.`;
  }

  if (lastRun.status === "failed") {
    return `${schedule}. Didn't run ${relativeTimeLabel(lastRun.at, nowMs, { inSentence: true })}: ${lastRun.error ?? "the agent couldn't start it."}`;
  }

  return `${schedule}. Last ran ${relativeTimeLabel(lastRun.at, nowMs, { inSentence: true })}.`;
};
