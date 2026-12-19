import type { RoutineWhen } from "@repo/contract/workspace/routines";

export interface RoutinePreset {
  readonly name: string;
  readonly instruction: string;
  readonly when: RoutineWhen;
}

export const ROUTINE_PRESETS: readonly RoutinePreset[] = [
  {
    instruction:
      "Write a note titled “Week of” and today's date that sums up what I saved and wrote in the past seven days. Group it by topic, link each file by its title, and end with the three things most worth coming back to. Put it in a folder named Recaps, making it if it isn't there.",
    name: "Weekly recap",
    when: { days: [1], kind: "daily", time: "09:00" },
  },
  {
    instruction:
      "Pick three things I saved more than a month ago that connect to what I've saved or written lately. Write a short note titled “Worth another look” that links each one, with a line on why it matters now.",
    name: "Resurface old saves",
    when: { days: [6], kind: "daily", time: "10:00" },
  },
  {
    instruction:
      "Read what I saved today. Where a save relates to a note I'm writing, add a link to it at the end of that note under a “Related” heading. Change nothing else.",
    name: "Link today's saves to my notes",
    when: { days: [0, 1, 2, 3, 4, 5, 6], kind: "daily", time: "21:00" },
  },
];
