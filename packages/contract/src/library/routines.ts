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

export const timeZoneSchema = z.string().min(1).max(64).refine(isTimeZone, "Unknown time zone");

const clockTimeSchema = z
  .string()
  .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/u)
  .describe("The time of day it runs, 24-hour HH:MM in the routine's time zone, such as 08:30.");

const weekdaySchema = z.number().int().min(0).max(6);

export const routineWhenSchema = z
  .discriminatedUnion("kind", [
    z.strictObject({
      days: z
        .array(weekdaySchema)
        .min(1)
        .max(7)
        .describe("The weekdays it runs on, 0 for Sunday through 6 for Saturday."),
      kind: z.literal("daily"),
      time: clockTimeSchema,
    }),
    z.strictObject({
      hours: z
        .number()
        .int()
        .min(1)
        .max(ROUTINE_EVERY_HOURS_MAX)
        .describe("How many hours apart it runs, counted from when it is saved."),
      kind: z.literal("every"),
    }),
    z.strictObject({ kind: z.literal("newSaves") }),
  ])
  .describe(
    "When it runs: daily at a time on chosen weekdays, every few hours, or a minute or two after new links, pages or files are saved, with those saves handed to it.",
  );

export type RoutineWhen = z.infer<typeof routineWhenSchema>;

export const routineInputSchema = z.strictObject({
  id: z
    .uuid()
    .optional()
    .describe(
      "The id of the routine to change, as list_routines gave it; omit to create a new routine.",
    ),
  instruction: z
    .string()
    .trim()
    .min(1)
    .max(ROUTINE_INSTRUCTION_MAX)
    .describe(
      "What the agent does on each run, written as a request to it, such as: Sum up what I saved this week in a new note.",
    ),
  name: z
    .string()
    .trim()
    .min(1)
    .max(ROUTINE_NAME_MAX)
    .describe("A short name, such as Weekly recap."),
  timeZone: timeZoneSchema.describe(
    "The IANA time zone its times are in, such as America/New_York: the person's own.",
  ),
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
