import type { JsonValue } from "@repo/contract/workspace/canonical-json";

import { dateValue } from "../view-dates.ts";

const DAY = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const MOMENT = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

/** Whether a date's start or end names a time of day beside its day. */
export const hasTime = (value: string) => value.length > 10;

const dateIn = (value: string) => {
  const date = new Date(hasTime(value) ? value : `${value}T00:00`);

  return Number.isNaN(date.getTime()) ? null : date;
};

const textOf = (value: string) => {
  const date = dateIn(value);

  return date === null ? value : (hasTime(value) ? MOMENT : DAY).format(date);
};

/** A date property in words. A range says what its ends share once: "Dec 10 – 12, 2026". */
export const dateText = (value: JsonValue | undefined) => {
  const held = dateValue.safeParse(value);

  if (!held.success) {
    return null;
  }

  const { start, end } = held.data;

  if (end === null) {
    return textOf(start);
  }

  const from = dateIn(start);
  const to = dateIn(end);

  // A day and a moment have no one format to share, and an impossible day has none at all.
  return from === null || to === null || hasTime(start) !== hasTime(end)
    ? `${textOf(start)} – ${textOf(end)}`
    : (hasTime(start) ? MOMENT : DAY).formatRange(from, to);
};
