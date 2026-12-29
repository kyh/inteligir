const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;

const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** How long ago `at` was, to end a sentence with. */
export const timeAgo = (at: Date, now = new Date()) => {
  const elapsed = now.getTime() - at.getTime();

  if (elapsed < MINUTE_MS) {
    return "just now";
  }

  if (elapsed < HOUR_MS) {
    return format.format(-Math.floor(elapsed / MINUTE_MS), "minute");
  }

  if (elapsed < DAY_MS) {
    return format.format(-Math.floor(elapsed / HOUR_MS), "hour");
  }

  if (elapsed < WEEK_MS) {
    return format.format(-Math.floor(elapsed / DAY_MS), "day");
  }

  return `on ${at.toLocaleDateString("en", { dateStyle: "medium" })}`;
};
