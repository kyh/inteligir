import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CONNECTION_FAILED, settleAuthSubmit, submitView } from "./auth-submit.ts";

const FORM = new FormData();

const offline = async () => {
  throw new TypeError("Failed to fetch");
};

describe("an auth form's submit", () => {
  it("settles an offline submit with a message, so the form comes back usable", async () => {
    const settled = await settleAuthSubmit(offline, FORM);
    assert.partialDeepStrictEqual(submitView(settled), { busy: false, error: CONNECTION_FAILED });
  });

  it("shows what a refusal said, and stays busy once the submit went through", async () => {
    const refused = await settleAuthSubmit(async () => "That code didn't work.", FORM);
    assert.partialDeepStrictEqual(submitView(refused), {
      busy: false,
      error: "That code didn't work.",
    });
    const through = await settleAuthSubmit(async () => null, FORM);
    assert.deepStrictEqual(submitView(through), { busy: true, done: true, error: null });
  });
});
