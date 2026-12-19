import type { WorkspaceItemFields } from "@repo/contract/workspace/workspace-item";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cardCaption } from "./card-caption.ts";

const SAVED = Date.UTC(2026, 9, 2, 12);

const caption = (fields: Pick<WorkspaceItemFields, "reading" | "site">) =>
  cardCaption({ fields: { ...fields, savedAt: SAVED } });

describe("a Workspace row's caption", () => {
  it("says a link waits for the cloud's read, and that the read failed", () => {
    assert.strictEqual(
      caption({ reading: { at: null, state: "pending" }, site: null }),
      "Waiting to be read",
    );
    assert.strictEqual(
      caption({ reading: { at: SAVED, error: "Gone.", state: "failed" }, site: "example.com" }),
      "Page not read",
    );
  });

  it("names a read link's site and the day it was saved, and a note's day alone", () => {
    const day = new Date(SAVED).toLocaleDateString();
    assert.strictEqual(
      caption({ reading: { at: SAVED, state: "read" }, site: "example.com" }),
      `example.com · ${day}`,
    );
    assert.strictEqual(caption({ reading: { state: "none" }, site: null }), day);
  });
});
