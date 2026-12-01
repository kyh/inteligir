import { createORPCErrorFromJson } from "@orpc/client";
import type { threadEventRowSchema } from "@repo/contract/library/library-wire";
import type { z } from "zod";
import { describe, expect, it } from "vitest";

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

const used = (toolUseId: string, name = "search_library") => ({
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

    expect(typesOf(blocks)).toStrictEqual(["user.message", "agent.message"]);
  });

  it("draws the reply as it is written last, after every event", () => {
    const { blocks } = conversationOf(
      [row(0, { text: "File these.", type: "user.message" }), row(1, used("a"))],
      "Filing",
    );

    expect(typesOf(blocks)).toStrictEqual(["user.message", "work", "draft"]);
    expect(blocks.at(-1)).toStrictEqual({ key: "draft", kind: "draft", text: "Filing" });
  });

  it("holds a turn under way from a message until a turn ends, a message sent mid-turn joining it", () => {
    const message = { text: "File these.", type: "user.message" };
    expect(conversation().underWay).toBe(false);
    expect(conversation(message).underWay).toBe(true);
    expect(conversation(message, ended("done")).underWay).toBe(false);
    expect(conversation(message, message, ended("cancelled")).underWay).toBe(false);
    expect(conversation(message, ended("done"), message, used("a")).underWay).toBe(true);
  });

  it("says a tool and an ending in the person's words", () => {
    expect(labelOf("search_library")).toStrictEqual(["Searched the library"]);
    expect(labelOf("web_search")).toStrictEqual(["Searched the web"]);
    expect(labelOf("web_fetch")).toStrictEqual(["Read a page"]);
    expect(labelOf("a_tool_from_later")).toStrictEqual(["Used the library"]);
    expect(endingWords("done")).toBe("");
    expect(endingWords("cancelled")).toBe("Stopped.");
    expect(endingWords("steps")).toBe(
      "Stopped: the agent did as much as one turn may. Ask it to go on.",
    );
    expect(endingWords("budget")).toBe(endingWords("allowance"));
  });

  it("says a finished run of work by its calls", () => {
    expect(doneWordsOf(conversation(progress).blocks)).toStrictEqual(["Thought it through"]);
    expect(doneWordsOf(conversation(used("a")).blocks)).toStrictEqual(["Worked through 1 step"]);
    expect(doneWordsOf(conversation(used("a"), used("b"), used("c")).blocks)).toStrictEqual([
      "Worked through 3 steps",
    ]);
  });
});

const refused = (code: string, data?: { readonly resetsAt: number }) =>
  createORPCErrorFromJson({ code, data, defined: true, message: code });

describe("a refused send", () => {
  it("says the allowance is used, and when it fills again", () => {
    const budget = refused("AGENT_BUDGET", { resetsAt: Date.UTC(2026, 10, 6, 0, 0) });
    expect(sendRefusalWords(budget, Date.UTC(2026, 10, 5, 12, 0))).toMatch(
      /^The agent has used today’s allowance\. It’s back at /u,
    );
  });

  it("says every account's day is spent apart from the person's own allowance", () => {
    const full = refused("SERVICE_UNAVAILABLE", { resetsAt: Date.UTC(2026, 10, 6, 0, 0) });
    const words = sendRefusalWords(full, Date.UTC(2026, 10, 5, 12, 0));
    expect(words).toMatch(/^The built-in agent is at capacity for today\. It’s back at /u);
    expect(words).not.toMatch(/allowance|Settings/u);
  });

  it("says the agent is off or out of reach, and any other refusal in its own sentence", () => {
    const off = refused("SERVICE_UNAVAILABLE");
    expect(sendRefusalWords(off, 0)).toMatch(/turn it on in Settings/u);
    expect(sendRefusalWords(refused("NOT_FOUND"), 0)).toBe("NOT_FOUND");
    expect(sendRefusalWords(new Error("offline"), 0)).toBe("The agent couldn't be reached.");
  });
});

describe("a conversation's blocks", () => {
  it("draws a run of the agent's notes and calls as one block, each call with how it ended", () => {
    const { blocks } = conversation(
      { text: "File these.", type: "user.message" },
      { text: "Looking first.", type: "agent.progress" },
      used("a"),
      result("a"),
      used("b", "organize_items"),
      result("b", true, "Not found."),
      used("c", "read_item"),
      { text: "Done.", type: "agent.message" },
    );

    expect(typesOf(blocks)).toStrictEqual(["user.message", "work", "agent.message"]);
    const [, work] = blocks;
    expect(work?.kind === "work" ? work.notes : null).toStrictEqual([
      { eventId: "1:1:0", text: "Looking first." },
    ]);
    expect(usesOf(blocks)).toStrictEqual([
      {
        kind: "done",
        label: "Searched the library",
        name: "search_library",
        reads: true,
        toolUseId: "a",
      },
      {
        kind: "failed",
        label: "Filed items",
        message: "Not found.",
        name: "organize_items",
        reads: false,
        toolUseId: "b",
      },
      { kind: "running", label: "Read an item", name: "read_item", reads: true, toolUseId: "c" },
    ]);
  });

  it("skips a result before its call, and a second result", () => {
    const { blocks } = conversation(
      result("a", true, "Too early."),
      used("a"),
      result("a"),
      result("a", true, "Again."),
    );

    expect(typesOf(blocks)).toStrictEqual(["work"]);
    expect(usesOf(blocks)).toStrictEqual([
      {
        kind: "done",
        label: "Searched the library",
        name: "search_library",
        reads: true,
        toolUseId: "a",
      },
    ]);
  });

  it("tells a call that changes nothing in the library from one that writes", () => {
    expect(readsOf("read_item")).toStrictEqual([true]);
    expect(readsOf("web_fetch")).toStrictEqual([true]);
    expect(readsOf("edit_item")).toStrictEqual([false]);
  });
});

describe("a thread's state", () => {
  it("says nothing while it rests, and that it works while it runs", () => {
    expect(statusWords("idle")).toBe("");
    expect(statusWords("running")).toBe("Working…");
  });
});
