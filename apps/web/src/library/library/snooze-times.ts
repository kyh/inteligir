const HOUR_MS = 3_600_000;

const MORNING_HOUR = 9;

const MONDAY = 1;

const morningAfter = (now: Date, days: number) => {
  const at = new Date(now);
  at.setDate(at.getDate() + days);
  at.setHours(MORNING_HOUR, 0, 0, 0);

  return at.getTime();
};

export const SNOOZES = [
  { label: "Later today", until: (now: Date) => now.getTime() + 3 * HOUR_MS },
  { label: "Tomorrow", until: (now: Date) => morningAfter(now, 1) },
  {
    label: "Next week",
    until: (now: Date) => morningAfter(now, ((MONDAY - now.getDay() + 6) % 7) + 1),
  },
] as const;
