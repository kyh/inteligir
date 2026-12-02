import assert from "node:assert/strict";
import { it } from "node:test";

import { AGENT_SYSTEM_PROMPT } from "./agent-prompt.ts";

const SYSTEM_MAX_CHARS = 100_000;

it("is short enough to cache", () => {
  assert.ok(AGENT_SYSTEM_PROMPT.length <= SYSTEM_MAX_CHARS);
});
