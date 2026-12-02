import type { RoutineWhen } from "@repo/contract/library/routines";
import { TZDate } from "@date-fns/tz";

const HOUR_MS = 60 * 60 * 1000;
const WEEK_DAYS = 7;

const nextSlotAfter = (
  when: Extract<RoutineWhen, { kind: "daily" }>,
  timeZone: string,
  after: number,
) => {
  const [hours = 0, minutes = 0] = when.time.split(":").map(Number);
  const today = new TZDate(after, timeZone);

  for (let ahead = 0; ahead <= WEEK_DAYS; ahead += 1) {
    const slot = new TZDate(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + ahead,
      hours,
      minutes,
      timeZone,
    );

    if (slot.getTime() > after && when.days.includes(slot.getDay())) {
      return slot.getTime();
    }
  }

  return null;
};

export const nextRunAfter = (when: RoutineWhen, timeZone: string, after: number) => {
  switch (when.kind) {
    case "daily": {
      return nextSlotAfter(when, timeZone, after);
    }

    case "every": {
      return after + when.hours * HOUR_MS;
    }

    case "newSaves": {
      return null;
    }

    default: {
      throw new Error(`unexpected ${String(when satisfies never)}`);
    }
  }
};
