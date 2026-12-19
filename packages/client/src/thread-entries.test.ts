import { createORPCErrorFromJson } from "@orpc/client";
import type { threadEventRowSchema } from "@repo/contract/workspace/workspace-wire";
import type { AgentUnavailable } from "@repo/contract/rpc/v1-errors";
import type { z } from "zod";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { conversationOf, endingWords, sendRefusalWords, statusWords } from "./thread-entries.ts";
import type { ThreadBlock } from "./thread-entries.ts";

const THREAD = "0199a4c2-0000-7000-8000-000000000001";

type StoredEvent = z.infer<typeof threadEventRowSchema>["event"];

const row = (line: number, event: StoredEvent) => ({
  at: 1_790_000_000_000 + line,
  event,
  eventId: `1:${String(line)}:0`,
  threadId: THREAD,
  type: "x",
});

const conversation = (...events: readonly StoredEvent[]) =>
  conversationOf(
    events.map((event, line) => row(line, event)),
    "",
  );

const ended = (reason: string) => ({ reason, turn: 1, type: "turn.ended" });

const used = (toolUseId: string, name = "search_workspace") => ({
  input: {},
  name,
  toolUseId,
  type: "agent.tool_use",
});

const result = (toolUseId: string, isError = false, summary = "[]") => ({
  isError,
  summary,
  toolUseId,
  type: "agent.tool_result",
});

const typesOf = (blocks: readonly ThreadBlock[]) =>
  blocks.map((block) => (block.kind === "entry" ? block.entry.event.type : block.kind));

const usesOf = (blocks: readonly ThreadBlock[]) =>
  blocks.flatMap((block) => (block.kind === "work" ? block.uses : []));

const labelOf = (name: string) =>
  usesOf(conversation(used("a", name)).blocks).map((use) => use.label);

const readsOf = (name: string) =>
  usesOf(conversation(used("a", name)).blocks).map((use) => use.reads);

const doneWordsOf = (blocks: readonly ThreadBlock[]) =>
  blocks.flatMap((block) => (block.kind === "work" ? [block.doneWords] : []));

const progress = { text: "Thinking.", type: "agent.progress" };

describe("a thread's entries", () => {
  it("reads the events in the order they came and skips one this build cannot parse", () => {
    const { blocks } = conversationOf(
      [
        row(0, { text: "File these.", type: "user.message" }),
        row(1, { kind: "from a newer cloud", type: "agent.future" }),
        row(2, { text: "Done.", type: "agent.message" }),
      ],
      "",
    );

    assert.deepStrictEqual(typesOf(blocks), ["user.message", "agent.message"]);
  });

  it("draws the reply as it is written last, after every event", () => {
    const { blocks } = conversationOf(
      [row(0, { text: "File these.", type: "user.message" }), row(1, used("a"))],
      "Filing",
    );

    assert.deepStrictEqual(typesOf(blocks), ["user.message", "work", "draft"]);
    assert.deepStrictEqual(blocks.at(-1), { key: "draft", kind: "draft", text: "Filing" });
  });

  it("holds a turn under way from a message until a turn ends, a message sent mid-turn joining it", () => {
    const message = { text: "File these.", type: "user.message" };
    assert.strictEqual(conversation().status, "idle");
    assert.strictEqual(conversation(message).status, "running");
    assert.strictEqual(conversation(message, ended("done")).status, "idle");
    assert.strictEqual(conversation(message, message, ended("cancelled")).status, "idle");
    assert.strictEqual(conversation(message, ended("done"), message, used("a")).status, "running");
  });

  it("says a tool and an ending in the person's words", () => {
    assert.deepStrictEqual(labelOf("search_workspace"), ["Searched the workspace"]);
    assert.deepStrictEqual(labelOf("web_search"), ["Searched the web"]);
    assert.deepStrictEqual(labelOf("web_fetch"), ["Read a page"]);
    assert.deepStrictEqual(labelOf("a_tool_from_later"), ["Used the workspace"]);
    assert.strictEqual(endingWords("done"), "");
    assert.strictEqual(endingWords("cancelled"), "Stopped.");
    assert.strictEqual(
      endingWords("steps"),
      "Stopped: the agent did as much as one turn may. Ask it to go on.",
    );
    assert.strictEqual(endingWords("budget"), endingWords("allowance"));
  });

  it("says a finished run of work by its calls", () => {
    assert.deepStrictEqual(doneWordsOf(conversation(progress).blocks), ["Thought it through"]);
    assert.deepStrictEqual(doneWordsOf(conversation(used("a")).blocks), ["Worked through 1 step"]);
    assert.deepStrictEqual(doneWordsOf(conversation(used("a"), used("b"), used("c")).blocks), [
      "Worked through 3 steps",
    ]);
  });
});

const refused = (code: string, data?: AgentUnavailable | { readonly resetsAt: number }) =>
  createORPCErrorFromJson({ code, data, defined: true, message: code });

describe("a refused send", () => {
  it("says the allowance is used, and when it fills again", () => {
    const budget = refused("AGENT_BUDGET", { resetsAt: Date.UTC(2026, 10, 6, 0, 0) });
    assert.match(
      sendRefusalWords(budget, Date.UTC(2026, 10, 5, 12, 0)),
      /^The agent has used today’s allowance\. It’s back at /u,
    );
  });

  it("says every account's day is spent apart from the person's own allowance", () => {
    const full = refused("SERVICE_UNAVAILABLE", {
      reason: "capacity",
      resetsAt: Date.UTC(2026, 10, 6, 0, 0),
    });

    const words = sendRefusalWords(full, Date.UTC(2026, 10, 5, 12, 0));
    assert.match(words, /^The built-in agent is at capacity for today\. It’s back at /u);
    assert.doesNotMatch(words, /allowance|Settings/u);
  });

  it("says the agent is off only when it is, and any other refusal in its own sentence", () => {
    const off = refused("SERVICE_UNAVAILABLE", { reason: "off" });
    assert.match(sendRefusalWords(off, 0), /turn it on in Settings/u);

    for (const reason of ["unreachable", "rejected"] as const) {
      const words = sendRefusalWords(refused("SERVICE_UNAVAILABLE", { reason }), 0);
      assert.doesNotMatch(words, /Settings|is off/u);
      assert.match(words, /^The built-in agent /u);
    }

    assert.strictEqual(sendRefusalWords(refused("NOT_FOUND"), 0), "NOT_FOUND");
    assert.strictEqual(sendRefusalWords(new Error("offline"), 0), "The agent couldn't be reached.");
  });
});

describe("a conversation's blocks", () => {
  it("draws a run of the agent's notes and calls as one block, each call with how it ended", () => {
    const { blocks } = conversation(
      { text: "File these.", type: "user.message" },
      { text: "Looking first.", type: "agent.progress" },
      used("a"),
      result("a"),
      used("b", "organize_files"),
      result("b", true, "Not found."),
      used("c", "read_file"),
      { text: "Done.", type: "agent.message" },
    );

    assert.deepStrictEqual(typesOf(blocks), ["user.message", "work", "agent.message"]);
    const [, work] = blocks;
    assert.deepStrictEqual(work?.kind === "work" ? work.notes : null, [
      { eventId: "1:1:0", text: "Looking first." },
    ]);
    assert.deepStrictEqual(usesOf(blocks), [
      {
        kind: "done",
        label: "Searched the workspace",
        name: "search_workspace",
        reads: true,
        toolUseId: "a",
      },
      {
        kind: "failed",
        label: "Filed files",
        message: "Not found.",
        name: "organize_files",
        reads: false,
        toolUseId: "b",
      },
      { kind: "running", label: "Read an file", name: "read_file", reads: true, toolUseId: "c" },
    ]);
  });

  it("skips a result before its call, and a second result", () => {
    const { blocks } = conversation(
      result("a", true, "Too early."),
      used("a"),
      result("a"),
      result("a", true, "Again."),
    );

    assert.deepStrictEqual(typesOf(blocks), ["work"]);
    assert.deepStrictEqual(usesOf(blocks), [
      {
        kind: "done",
        label: "Searched the workspace",
        name: "search_workspace",
        reads: true,
        toolUseId: "a",
      },
    ]);
  });

  it("stops a call its turn ended without answering, and keeps the ones it answered", () => {
    const { blocks } = conversation(
      { text: "Go.", type: "user.message" },
      used("a"),
      result("a"),
      used("b", "edit_file"),
      ended("failed"),
      result("b"),
    );

    assert.deepStrictEqual(
      usesOf(blocks).map(({ kind, toolUseId }) => ({ kind, toolUseId })),
      [
        { kind: "done", toolUseId: "a" },
        { kind: "stopped", toolUseId: "b" },
      ],
    );
  });

  it("tells a call that changes nothing in the workspace from one that writes", () => {
    assert.deepStrictEqual(readsOf("read_file"), [true]);
    assert.deepStrictEqual(readsOf("web_fetch"), [true]);
    assert.deepStrictEqual(readsOf("edit_file"), [false]);
  });
});

describe("a thread's state", () => {
  it("says nothing while it rests, and that it works while it runs", () => {
    assert.strictEqual(statusWords("idle"), "");
    assert.strictEqual(statusWords("running"), "Working…");
  });
});
