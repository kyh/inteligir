import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { routineSentence, whenSentence } from "./routine-sentence.ts";

const NOW = Date.parse("2026-12-02T12:00:00Z");
const HOUR_MS = 60 * 60 * 1000;

const expectEq = (got: string, want: string) => {
  assert.strictEqual(got, want);
};

describe("a routine's sentence", () => {
  it("names the schedule as a person says it", () => {
    expectEq(
      whenSentence({ days: [0, 1, 2, 3, 4, 5, 6], kind: "daily", time: "08:00" }),
      "Every day at 8:00 AM",
    );
    expectEq(
      whenSentence({ days: [5, 1, 2, 3, 4], kind: "daily", time: "17:30" }),
      "Weekdays at 5:30 PM",
    );
    expectEq(whenSentence({ days: [1], kind: "daily", time: "00:05" }), "Mondays at 12:05 AM");
    expectEq(
      whenSentence({ days: [5, 1, 3], kind: "daily", time: "12:00" }),
      "Mon, Wed, Fri at 12:00 PM",
    );
    expectEq(whenSentence({ hours: 1, kind: "every" }), "Every hour");
    expectEq(whenSentence({ hours: 6, kind: "every" }), "Every 6 hours");
    expectEq(whenSentence({ kind: "newSaves" }), "When you save something new");
  });

  it("says how the last run went, and the zone only when it isn't the device's", () => {
    const routine = {
      lastRun: null,
      paused: false,
      timeZone: "Europe/London",
      when: { days: [1], kind: "daily" as const, time: "09:00" },
    };

    expectEq(routineSentence(routine, NOW, "Europe/London"), "Mondays at 9:00 AM. Hasn't run yet.");
    expectEq(
      routineSentence(
        {
          ...routine,
          lastRun: {
            at: NOW - 2 * HOUR_MS,
            error: null,
            status: "started",
            threadId: "t",
            trigger: "schedule",
          },
        },
        NOW,
        "America/New_York",
      ),
      "Mondays at 9:00 AM (Europe/London). Last ran 2h ago.",
    );
    expectEq(
      routineSentence(
        {
          ...routine,
          lastRun: {
            at: NOW,
            error: "The agent is off.",
            status: "failed",
            threadId: null,
            trigger: "manual",
          },
          paused: true,
        },
        NOW,
        "Europe/London",
      ),
      "Paused. Didn't run just now: The agent is off.",
    );
  });
});
