import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { confirmDialogReducer } from "#/components/alert-dialog-machine.ts";
import type { ConfirmDialogEvent, ConfirmDialogState } from "#/components/alert-dialog-machine.ts";

const closed: ConfirmDialogState<string> = { confirming: false, content: null, id: 0, open: false };

const run = (state: ConfirmDialogState<string>, ...events: ConfirmDialogEvent<string>[]) => {
  let next = state;

  for (const event of events) {
    next = confirmDialogReducer(next, event);
  }

  return next;
};

const opened = run(closed, { content: "Delete?", type: "open" });
const confirming = run(opened, { type: "confirm" });

describe("confirmDialogReducer", () => {
  test("confirm runs once: a second confirm while running is ignored", () => {
    assert.equal(confirming.confirming, true);
    assert.equal(run(confirming, { type: "confirm" }), confirming);
  });

  test("a closed dialog confirms nothing", () => {
    assert.equal(run(closed, { type: "confirm" }), closed);
  });

  test("a confirm that succeeds closes the dialog and keeps its content for the exit animation", () => {
    assert.deepEqual(run(confirming, { id: 1, ok: true, type: "settle" }), {
      confirming: false,
      content: "Delete?",
      id: 1,
      open: false,
    });
  });

  test("a confirm that fails leaves the dialog open for another try", () => {
    assert.deepEqual(run(confirming, { id: 1, ok: false, type: "settle" }), {
      confirming: false,
      content: "Delete?",
      id: 1,
      open: true,
    });
  });

  test("dismiss closes an idle dialog but not one that is confirming", () => {
    assert.equal(run(opened, { type: "dismiss" }).open, false);
    assert.equal(run(confirming, { type: "dismiss" }), confirming);
  });

  test("a new dialog drops the running confirm, so its late settle cannot close the new one", () => {
    const replaced = run(confirming, { content: "Remove member?", type: "open" });

    assert.equal(run(replaced, { id: 1, ok: true, type: "settle" }), replaced);
    assert.equal(replaced.open, true);
  });

  test("a dropped confirm's late settle cannot close or unlock a new dialog that is confirming", () => {
    const replaced = run(
      confirming,
      { content: "Remove member?", type: "open" },
      { type: "confirm" },
    );

    assert.equal(run(replaced, { id: 1, ok: true, type: "settle" }), replaced);
    assert.equal(run(replaced, { id: 1, ok: false, type: "settle" }), replaced);
    assert.equal(run(replaced, { id: 2, ok: true, type: "settle" }).open, false);
  });
});
