import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { anchorShift } from "@repo/editor/run-anchoring";

const ESTIMATE = 4800;

const change = (over: Partial<Parameters<typeof anchorShift>[0][number]>) => ({
  estimate: ESTIMATE,
  landedIn: false,
  now: 18_000,
  top: -4000,
  was: ESTIMATE,
  ...over,
});

describe("how far the view moves for a run's change of size", () => {
  it("follows a run wholly above the view, and one drawn for the first time with its top above", () => {
    assert.strictEqual(anchorShift([change({ now: 3000, top: -5000, was: 2000 })]), 1000);
    assert.strictEqual(anchorShift([change({})]), 18_000 - ESTIMATE);
  });

  it("leaves a drawn run in view, a run below the view's top, and the run a jump or the caret landed in", () => {
    assert.strictEqual(anchorShift([change({ now: 2100, top: -500, was: 2000 })]), 0);
    assert.strictEqual(anchorShift([change({ top: 200 })]), 0);
    assert.strictEqual(anchorShift([change({ landedIn: true })]), 0);
  });
});
