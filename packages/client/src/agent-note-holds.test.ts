import { QueryClient } from "@tanstack/query-core";
import type { AgentEvent } from "@repo/contract/workspace/agent-events";
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";

import { AGENT_HOLD_MS, followNoteEdits, openNoteEdits } from "./agent-note-holds.ts";
import type { NoteEditMove } from "./agent-note-holds.ts";

const THREAD = "0199a4c2-0000-7000-8000-0000000000e1";
const OTHER_THREAD = "0199a4c2-0000-7000-8000-0000000000e2";
const NOTE = "0199a4c2-0000-7000-8000-0000000000a1";

let line = 0;

const row = (event: AgentEvent) => {
  line += 1;

  return { at: line, event, eventId: `1:${String(line)}:0`, threadId: THREAD, type: "agent" };
};

const editing = (toolUseId: string, id = NOTE) =>
  row({ input: { id, ops: [] }, name: "edit_file", toolUseId, type: "agent.tool_use" });

const reading = (toolUseId: string) =>
  row({ input: { id: NOTE }, name: "read_file", toolUseId, type: "agent.tool_use" });

const result = (toolUseId: string) =>
  row({ isError: false, summary: "", toolUseId, type: "agent.tool_result" });

const ended = () => row({ reason: "done", turn: 1, type: "turn.ended" });

const eventsKey = (threadId?: string) =>
  threadId === undefined
    ? ["workspace", "agent", "events"]
    : ["workspace", "agent", "events", { input: { threadId } }];

describe("the agent's edits of a note in a conversation's events", () => {
  it("holds an edit_file call from its use until its result, by the file it edits", () => {
    const open = openNoteEdits([editing("call-1"), reading("call-2")]);
    assert.deepStrictEqual([...open], [["call-1", NOTE]]);
    assert.deepStrictEqual([...openNoteEdits([result("call-1")], open)], []);
  });

  it("lets every call go at the end of its turn, and passes over rows it cannot read", () => {
    assert.deepStrictEqual([...openNoteEdits([editing("call-1"), { not: "a row" }, ended()])], []);
    assert.deepStrictEqual(
      [
        ...openNoteEdits([
          row({ input: {}, name: "edit_file", toolUseId: "x", type: "agent.tool_use" }),
        ]),
      ],
      [],
    );
  });
});

describe("following the agent's edits across the conversations a device holds", () => {
  let queryClient: QueryClient;
  let moves: NoteEditMove[];
  let stop: () => void;

  const follow = () => {
    stop = followNoteEdits(queryClient.getQueryCache(), eventsKey(), (move) => {
      moves.push(move);
    });
  };

  const holding = (threadId: string, rows: readonly unknown[]) => {
    queryClient.setQueryData(eventsKey(threadId), { draft: "", rows });
  };

  beforeEach(() => {
    mock.timers.enable();
    queryClient = new QueryClient();
    moves = [];
    stop = () => {};
  });

  afterEach(() => {
    stop();
    queryClient.clear();
    mock.timers.reset();
  });

  it("tells a call as it starts and as its result lands", () => {
    follow();
    const use = editing("call-1");
    holding(THREAD, [use]);
    assert.deepStrictEqual(moves, [{ callId: "call-1", fileId: NOTE, phase: "started" }]);
    holding(THREAD, [use, result("call-1")]);
    assert.deepStrictEqual(moves.at(-1), { callId: "call-1", fileId: NOTE, phase: "finished" });
  });

  it("tells a call open as following begins, and never one closed before it", () => {
    holding(THREAD, [editing("call-1"), result("call-1")]);
    holding(OTHER_THREAD, [editing("call-2")]);
    follow();
    assert.deepStrictEqual(moves, [{ callId: "call-2", fileId: NOTE, phase: "started" }]);
  });

  it("reads no row twice as a reply's draft grows", () => {
    follow();
    const rows = [editing("call-1")];
    holding(THREAD, rows);
    queryClient.setQueryData(eventsKey(THREAD), { draft: "Work", rows });
    queryClient.setQueryData(eventsKey(THREAD), { draft: "Working", rows });
    assert.strictEqual(moves.length, 1);
  });

  it("lets a call go a minute after it began when no result comes, and once only", () => {
    follow();
    const use = editing("call-1");
    holding(THREAD, [use]);
    mock.timers.tick(AGENT_HOLD_MS);
    assert.deepStrictEqual(moves.at(-1), { callId: "call-1", fileId: NOTE, phase: "finished" });
    holding(THREAD, [use, result("call-1")]);
    assert.strictEqual(moves.length, 2);
  });

  it("lets every call of a conversation go once the device lets the conversation go", () => {
    follow();
    holding(THREAD, [editing("call-1")]);
    queryClient.removeQueries({ queryKey: eventsKey(THREAD) });
    assert.deepStrictEqual(moves.at(-1), { callId: "call-1", fileId: NOTE, phase: "finished" });
  });

  it("follows nothing outside the conversations' events, and stops when asked", () => {
    follow();
    queryClient.setQueryData(["workspace", "files"], { rows: [editing("call-9")] });
    assert.deepStrictEqual(moves, []);
    stop();
    holding(THREAD, [editing("call-1")]);
    assert.deepStrictEqual(moves, []);
  });
});
