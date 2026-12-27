import { APP_GAPS, appCalls } from "@repo/client/test-support/app-calls.test-utils";
import { parityProblems } from "@repo/contract/test-support/surface-parity.test-utils";
import assert from "node:assert/strict";
import { it } from "node:test";

const IMPORT =
  "importing is done once, from exports a computer holds that can run to gigabytes (ADR 0044)";

const EXCEPTIONS = {
  extras: {},
  gaps: {
    ...APP_GAPS,
    "workspace.imports.named": IMPORT,
    "workspace.imports.settle": IMPORT,
    "workspace.imports.write": IMPORT,
    "workspace.listing.children": "the sidebar's tree; the phone opens a folder as a listing",
  },
};

it("does on iPhone what the contract does, or says why not", async () => {
  assert.deepStrictEqual(parityProblems(EXCEPTIONS, await appCalls(import.meta.dirname)), []);
});
