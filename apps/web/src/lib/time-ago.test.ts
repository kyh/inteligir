import assert from "node:assert/strict";
import { test } from "node:test";

import { timeAgo } from "./time-ago.ts";

const NOW = new Date("2026-06-15T12:00:00Z");

test("says how long ago in the largest whole unit, then the date", () => {
  assert.equal(timeAgo(new Date("2026-06-15T11:59:30Z"), NOW), "just now");
  assert.equal(timeAgo(new Date("2026-06-15T11:58:30Z"), NOW), "1 minute ago");
  assert.equal(timeAgo(new Date("2026-06-15T09:30:00Z"), NOW), "2 hours ago");
  assert.equal(timeAgo(new Date("2026-06-14T11:00:00Z"), NOW), "yesterday");
  assert.equal(timeAgo(new Date("2026-05-10T12:00:00Z"), NOW), "on May 10, 2026");
});

test("a clock that runs behind the server's says just now", () => {
  assert.equal(timeAgo(new Date("2026-06-15T12:00:05Z"), NOW), "just now");
});
