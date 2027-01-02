import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { unready, workflowGraphSchema } from "@repo/contract/workflows/workflow-graph";

import { addStep, changeStep, connect, removeStep, stepsToLeadTo } from "./workflow-canvas.ts";
import { newName, STARTERS } from "./workflow-starters.ts";

const BLANK = workflowGraphSchema.parse({
  edges: [],
  steps: [{ id: "when", kind: "when", origin: null, source: "page", x: 0, y: 0 }],
});

const asked = addStep(BLANK, { after: "when", id: "ask", kind: "ask" });
const both = addStep(asked, { after: "ask", id: "one", kind: "do" });
const all = addStep(both, { after: "ask", id: "two", kind: "do" });

describe("a workflow on the canvas", () => {
  it("leads to each step added, yes before no", () => {
    assert.deepStrictEqual(all.edges, [
      { answer: null, from: "when", to: "ask" },
      { answer: "yes", from: "ask", to: "one" },
      { answer: "no", from: "ask", to: "two" },
    ]);

    assert.deepStrictEqual(workflowGraphSchema.parse(all), all);
  });

  it("puts a step between two that follow each other, with room for it", () => {
    const filed = addStep(BLANK, { after: "when", id: "file", kind: "do" });
    const between = addStep(filed, { after: "when", id: "look", kind: "words" });

    assert.deepStrictEqual(between.edges, [
      { answer: null, from: "when", to: "look" },
      { answer: "yes", from: "look", to: "file" },
    ]);

    assert.deepStrictEqual(
      between.steps.map(({ id, y }) => [id, y]),
      [
        ["when", 0],
        ["file", 300],
        ["look", 150],
      ],
    );
  });

  it("never puts a step on top of another", () => {
    const more = addStep(all, { after: "ask", id: "three", kind: "do" });
    const places = new Set(more.steps.map(({ x, y }) => `${String(x)} ${String(y)}`));
    assert.strictEqual(places.size, more.steps.length);
    assert.strictEqual(more.edges.length, all.edges.length);
  });

  it("never goes in a circle or back to its trigger", () => {
    const way = { answer: null, from: "one" };
    assert.strictEqual(connect(all, { ...way, to: "ask" }), all);
    assert.strictEqual(connect(all, { ...way, to: "when" }), all);

    assert.deepStrictEqual(
      stepsToLeadTo(all, "one", null).map(({ id }) => id),
      ["two"],
    );
  });

  it("loses a step with its ways, but never its trigger", () => {
    assert.deepStrictEqual(removeStep(all, "ask").edges, []);
    assert.strictEqual(removeStep(all, "when"), all);
  });

  it("is ready once the steps it reaches are filled in", () => {
    const [starter] = STARTERS;
    assert.ok(starter);
    assert.strictEqual(unready(starter.graph), null);
    assert.strictEqual(unready(asked), "Connect a step that does something.");

    const filled = changeStep(removeStep(all, "two"), {
      id: "ask",
      kind: "ask",
      question: "Is it?",
      x: 0,
      y: 0,
    });

    assert.strictEqual(unready(filled), "Say what to do.");
  });

  it("gets a name no other has", () => {
    assert.strictEqual(newName("Log", ["Mail"]), "Log");
    assert.strictEqual(newName("Log", ["Log", "Log 2"]), "Log 3");
  });

  it("can begin from every starter", () => {
    for (const { graph } of STARTERS) {
      assert.deepStrictEqual(workflowGraphSchema.parse(graph), graph);
    }
  });
});
