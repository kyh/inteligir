import type { ListedFile } from "@repo/client/workspace-queries";
import { defNamed } from "@repo/contract/workspace/properties";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { dayOf } from "@repo/contract/workspace/views";
import type { View } from "@repo/contract/workspace/views";
import { z } from "zod";

// Days are "YYYY-MM-DD" in the device's own time, as the view engine reads them.

const partsOf = (day: string) => {
  const [year = 1970, month = 1, date = 1] = day.split("-").map(Number);

  return { date, month, year };
};

export const dateOfDay = (day: string) => {
  const { year, month, date } = partsOf(day);

  return new Date(year, month - 1, date);
};

export const addDays = (day: string, days: number) => {
  const at = dateOfDay(day);

  return dayOf(new Date(at.getFullYear(), at.getMonth(), at.getDate() + days).getTime());
};

export const daysBetween = (from: string, to: string) =>
  Math.round((dateOfDay(to).getTime() - dateOfDay(from).getTime()) / 86_400_000);

/** The date property a calendar or timeline places files by: its own, or the first one typed. */
export const dateField = (view: View, defs: readonly PropertyDef[]) => {
  const named = view.dateBy === null ? null : defNamed(defs, view.dateBy);

  return named?.type === "date" ? named : (defs.find((def) => def.type === "date") ?? null);
};

const dateValue = z.object({ end: z.string().nullable(), start: z.string() });

export interface Span {
  readonly start: string;
  readonly end: string;
  // Whether the value held a time as well as a day, which a move keeps.
  readonly moment: { readonly start: string; readonly end: string | null } | null;
}

/** The days a file's date covers, from its start to its end (the start alone without one). */
export const spanOf = (properties: ListedFile["fields"]["properties"], name: string) => {
  const key = Object.keys(properties).find((held) => held.toLowerCase() === name.toLowerCase());
  const held = dateValue.safeParse(key === undefined ? null : properties[key]);

  if (!held.success) {
    return null;
  }

  const start = held.data.start.slice(0, 10);
  const end = held.data.end?.slice(0, 10) ?? start;
  const timed = held.data.start.length > 10;

  return {
    end: end < start ? start : end,
    moment: timed ? { end: held.data.end, start: held.data.start } : null,
    start,
  } satisfies Span;
};

const shiftValue = (value: string, days: number) =>
  `${addDays(value.slice(0, 10), days)}${value.slice(10)}`;

/** A date moved by whole days, its length and any time of day kept. */
export const movedDate = (span: Span, days: number) => {
  if (span.moment !== null) {
    return {
      end: span.moment.end === null ? null : shiftValue(span.moment.end, days),
      start: shiftValue(span.moment.start, days),
    };
  }

  return {
    end: span.end === span.start ? null : addDays(span.end, days),
    start: addDays(span.start, days),
  };
};
