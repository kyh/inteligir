import { agentViewContextSchema } from "@repo/contract/workspace/workspace-wire";
import { WORKSPACE_SELECTION_MAX } from "@repo/contract/workspace-scope";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { composerPlaceholder, sendInput, viewContextOf } from "./agent-send.ts";

const FILE = "0199a4c2-0000-7000-8000-0000000000a1";
const THREAD = "0199a4c2-0000-7000-8000-000000000001";

const ids = (count: number) =>
  Array.from(
    { length: count },
    (_, index) => `0199a4c2-0000-7000-8000-${String(index).padStart(12, "0")}`,
  );

describe("the screen a message leaves from", () => {
  it("is the open file whatever the workspace shows", () => {
    assert.deepStrictEqual(
      viewContextOf({
        kind: "link",
        openFile: FILE,
        scope: { kind: "all" },
        selected: { count: 2, ids: ids(2) },
      }),
      { fileId: FILE, surface: "file" },
    );
  });

  it("is the scope, its kind and the first of the selection, counted past what the screen read", () => {
    const context = viewContextOf({
      kind: "link",
      openFile: null,
      scope: { kind: "all" },
      selected: { count: 8512, ids: ids(WORKSPACE_SELECTION_MAX + 3) },
    });

    assert.deepStrictEqual(context, {
      fileIds: ids(WORKSPACE_SELECTION_MAX),
      kinds: ["link"],
      scope: { kind: "all" },
      selected: 8512,
      surface: "workspace",
    });
    assert.deepStrictEqual(agentViewContextSchema.parse(context), context);
  });

  it("names no kind when the workspace is not narrowed to one, and nothing from Deleted", () => {
    assert.deepStrictEqual(
      viewContextOf({
        kind: null,
        openFile: null,
        scope: { kind: "all" },
        selected: { count: 0, ids: [] },
      }),
      { fileIds: [], scope: { kind: "all" }, selected: 0, surface: "workspace" },
    );
    assert.strictEqual(
      viewContextOf({
        kind: null,
        openFile: null,
        scope: { kind: "deleted" },
        selected: { count: 1, ids: ids(1) },
      }),
      undefined,
    );
  });
});

describe("what the composer sends", () => {
  it("sends the person's words on the thread open, from the screen they left, in their time zone", () => {
    const viewContext = { fileId: FILE, surface: "file" } as const;

    assert.deepStrictEqual(
      sendInput({
        text: "  File this. ",
        threadId: THREAD,
        timeZone: "Europe/Lisbon",
        viewContext,
      }),
      { text: "File this.", threadId: THREAD, timeZone: "Europe/Lisbon", viewContext },
    );

    assert.deepStrictEqual(
      sendInput({ text: "Hi", threadId: null, timeZone: "", viewContext: undefined }),
      { text: "Hi" },
    );
  });

  it("sends nothing for an empty field", () => {
    assert.strictEqual(
      sendInput({ text: "  ", threadId: null, timeZone: "UTC", viewContext: undefined }),
      null,
    );
  });

  it("says what the field asks for", () => {
    assert.strictEqual(composerPlaceholder(null), "Ask the agent…");
    assert.strictEqual(composerPlaceholder(THREAD), "Reply…");
  });
});
