import { z } from "zod";

export const ROUTINE_NAME_MAX = 60;
export const ROUTINE_INSTRUCTION_MAX = 4000;
export const ROUTINES_MAX = 50;
export const ROUTINE_RUNS_KEPT = 20;
export const ROUTINE_EVERY_HOURS_MAX = 168;
export const ROUTINE_NEW_SAVES_MAX = 200;

export const ROUTINE_TRIGGERS = ["schedule", "saves", "manual"] as const;
export const ROUTINE_RUN_STATUSES = ["started", "failed"] as const;

const isTimeZone = (zone: string) => {
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: zone }).resolvedOptions().timeZone !== "";
  } catch {
    return false;
  }
};

const timeZoneSchema = z.string().min(1).max(64).refine(isTimeZone, "Unknown time zone");

const clockTimeSchema = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/u);

const weekdaySchema = z.number().int().min(0).max(6);

export const routineWhenSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    days: z.array(weekdaySchema).min(1).max(7),
    kind: z.literal("daily"),
    time: clockTimeSchema,
  }),
  z.strictObject({
    hours: z.number().int().min(1).max(ROUTINE_EVERY_HOURS_MAX),
    kind: z.literal("every"),
  }),
  z.strictObject({ kind: z.literal("newSaves") }),
]);

export type RoutineWhen = z.infer<typeof routineWhenSchema>;

export const routineInputSchema = z.strictObject({
  id: z.uuid(),
  instruction: z.string().trim().min(1).max(ROUTINE_INSTRUCTION_MAX),
  name: z.string().trim().min(1).max(ROUTINE_NAME_MAX),
  timeZone: timeZoneSchema,
  when: routineWhenSchema,
});

export type RoutineInput = z.infer<typeof routineInputSchema>;

const instant = z.number().int().nonnegative();

export const routineRunSchema = z.object({
  at: instant,
  error: z.string().nullable(),
  status: z.enum(ROUTINE_RUN_STATUSES),
  threadId: z.string().nullable(),
  trigger: z.enum(ROUTINE_TRIGGERS),
});

export type RoutineRun = z.infer<typeof routineRunSchema>;

export const routineRowSchema = z.object({
  createdAt: instant,
  id: z.string(),
  instruction: z.string(),
  lastRun: routineRunSchema.nullable(),
  name: z.string(),
  nextRunAt: instant.nullable(),
  paused: z.boolean(),
  timeZone: z.string(),
  updatedAt: instant,
  when: routineWhenSchema,
});

export type RoutineRow = z.infer<typeof routineRowSchema>;
