import { createSlateEditor } from "platejs";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { getLiveEditor, onLiveEditor, registerLiveEditor } from "@repo/editor/live-editor";

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) {
    cleanup();
  }
});

describe("the live editors, by the item each holds", () => {
  it("answers for an item while its editor is registered, and not once it leaves", () => {
    const editor = createSlateEditor();
    const off = registerLiveEditor("item-a", editor);
    assert.strictEqual(getLiveEditor("item-a"), editor);
    off();
    assert.strictEqual(getLiveEditor("item-a"), null);
  });

  it("keeps the incoming editor when the replaced one's disposer runs", () => {
    const outgoing = createSlateEditor();
    const incoming = createSlateEditor();
    const offOutgoing = registerLiveEditor("item-a", outgoing);
    cleanups.push(registerLiveEditor("item-a", incoming));
    offOutgoing();
    assert.strictEqual(getLiveEditor("item-a"), incoming);
  });

  it("hands a waiter the item's editor now, or once it first answers, and none after a stop", () => {
    const heard: string[] = [];
    const early = createSlateEditor();

    const stopped = onLiveEditor("item-b", () => {
      heard.push("stopped");
    });

    stopped();
    onLiveEditor("item-b", (editor) => {
      heard.push(editor === early ? "waited" : "another");
    });
    assert.strictEqual(heard.length, 0);
    cleanups.push(registerLiveEditor("item-b", early));
    onLiveEditor("item-b", (editor) => {
      heard.push(editor === early ? "now" : "another");
    });
    cleanups.push(registerLiveEditor("item-b", createSlateEditor()));
    assert.deepStrictEqual(heard, ["waited", "now"]);
  });
});
