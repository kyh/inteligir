import type { ListedFile } from "@repo/client/workspace-queries";
import { defNamed } from "@repo/contract/workspace/properties";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { dayOf } from "@repo/contract/workspace/views";
import type { View } from "@repo/contract/workspace/views";
import { z } from "zod";

// Days are "YYYY-MM-DD" in the device's own time, as the view engine reads them.

const DAY_LENGTH = 10;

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

/** The first day of the month some months from the one holding a day. */
export const monthFrom = (day: string, months: number) => {
  const at = dateOfDay(day);

  return dayOf(new Date(at.getFullYear(), at.getMonth() + months, 1).getTime());
};

const WEEKS_SHOWN = 6;

/** The days a month's page shows: six whole weeks, from the one its first day falls in. */
export const monthGrid = (month: string) => {
  const start = addDays(month, -dateOfDay(month).getDay());

  return Array.from({ length: WEEKS_SHOWN * 7 }, (_, index) => addDays(start, index));
};

/** The date property a calendar or timeline places files by: its own, or the first one typed. */
export const dateField = (view: View, defs: readonly PropertyDef[]) => {
  const named = view.dateBy === null ? null : defNamed(defs, view.dateBy);

  return named?.type === "date" ? named : (defs.find((def) => def.type === "date") ?? null);
};

/** A date property's value: a day or a moment it starts on, and one it ends on or null. */
export const dateValue = z.object({ end: z.string().nullable(), start: z.string() });

type DateValue = z.infer<typeof dateValue>;

export interface Span {
  readonly start: string;
  readonly end: string;
  // The date as the file holds it, with any times of day, which a move keeps.
  readonly held: DateValue;
}

/** The days a file's date covers, from its start to its end (the start alone without one). */
export const spanOf = (properties: ListedFile["fields"]["properties"], name: string) => {
  const key = Object.keys(properties).find((held) => held.toLowerCase() === name.toLowerCase());
  const held = dateValue.safeParse(key === undefined ? null : properties[key]);

  if (!held.success) {
    return null;
  }

  const start = held.data.start.slice(0, DAY_LENGTH);
  const end = held.data.end?.slice(0, DAY_LENGTH) ?? start;

  return { end: end < start ? start : end, held: held.data, start } satisfies Span;
};

const shifted = (value: string, days: number) =>
  `${addDays(value.slice(0, DAY_LENGTH), days)}${value.slice(DAY_LENGTH)}`;

/** A date moved by whole days, its length and any time of day kept. */
export const movedDate = ({ held }: Span, days: number) =>
  ({
    end: held.end === null ? null : shifted(held.end, days),
    start: shifted(held.start, days),
  }) satisfies DateValue;

// A day with no time of day lasts all day, so it's before a moment only when its day is.
const isBefore = (a: string, b: string) => {
  const shared = Math.min(a.length, b.length);

  return a.slice(0, shared) < b.slice(0, shared);
};

/** A date with new days picked for it, each keeping the time of day it had; an end before its start goes. */
export const repickedDate = (held: DateValue | null, start: string, end: string) => {
  const from = `${start}${held?.start.slice(DAY_LENGTH) ?? ""}`;
  const to = `${end}${held?.end?.slice(DAY_LENGTH) ?? ""}`;

  return { end: end === "" || isBefore(to, from) ? null : to, start: from } satisfies DateValue;
};

interface Spanned {
  readonly span: Span;
}

const later = (a: string, b: string) => (a > b ? a : b);

const earlier = (a: string, b: string) => (a < b ? a : b);

/** What falls on each of the days from `first` to `last`, however long before it began. */
export const byDay = <T extends Spanned>(dated: readonly T[], first: string, last: string) => {
  const days = new Map<string, T[]>();

  for (const each of dated) {
    const end = earlier(each.span.end, last);

    for (let day = later(each.span.start, first); day <= end; day = addDays(day, 1)) {
      days.set(day, [...(days.get(day) ?? []), each]);
    }
  }

  return days;
};

/** Which of a window's days a bar runs from and to, or null when it falls outside them. */
export const barIn = (span: Span, first: string, days: number) => {
  const from = daysBetween(first, span.start);
  const to = daysBetween(first, span.end);

  return to < 0 || from >= days ? null : { from: Math.max(0, from), to: Math.min(days - 1, to) };
};
