/** A reminder as the workspace lists it: `at` is a day and time on the device's own clock. */
export interface Reminder {
  readonly at: string;
  readonly blockId: string;
  readonly fileId: string;
  readonly text: string;
  readonly title: string;
}

const AT_RE = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})T(?<hour>\d{2}):(?<minute>\d{2})$/u;

/** When a reminder is due on this device, in epoch milliseconds, or null when `at` isn't a time. */
export const reminderTime = (at: string) => {
  const parts = AT_RE.exec(at)?.groups;

  if (parts === undefined) {
    return null;
  }

  const { year, month, day, hour, minute } = parts;

  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
  ).getTime();
};

/** Names one reminder at one time, so a moved reminder reminds again and a shown one doesn't. */
export const reminderKey = (reminder: Reminder) =>
  `${reminder.fileId}:${reminder.blockId}:${reminder.at}`;

/** The reminders due from `from` up to `until`, each with when it is due, soonest first. */
export const remindersBetween = (reminders: readonly Reminder[], from: number, until: number) =>
  reminders
    .flatMap((reminder) => {
      const due = reminderTime(reminder.at);

      return due === null || due < from || due > until ? [] : [{ due, reminder }];
    })
    .toSorted((a, b) => a.due - b.due);
