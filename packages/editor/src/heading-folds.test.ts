import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { TElement } from "platejs";

import { derive, foldsStore, forgetHeadingFolds, toggleFold } from "@repo/editor/heading-folds";

const h2 = (id: string, text: string) =>
  ({ children: [{ text }], id, type: "h2" }) satisfies TElement;

const p = (id: string, text: string) =>
  ({ children: [{ text }], id, type: "p" }) satisfies TElement;

const hiddenIn = (itemId: string, children: readonly TElement[]) => [
  ...derive(children, itemId, foldsStore.getState()[itemId] ?? []).hidden,
];

afterEach(() => {
  forgetHeadingFolds();
});

describe("folds over a live document", () => {
  it("keeps a fold on its heading as blocks land above and inside the section", () => {
    const note = [h2("a", "A"), p("a-body", "a body"), h2("b", "B"), p("b-body", "b body")];
    toggleFold("fold-live", "a", note);
    assert.deepStrictEqual(hiddenIn("fold-live", note), ["a-body"]);

    const landed = [p("top", "top"), h2("a", "A line"), p("inside", "inside"), ...note.slice(1)];
    assert.deepStrictEqual(hiddenIn("fold-live", landed), ["inside", "a-body"]);

    const headed = [...landed.slice(0, 3), h2("c", "C"), ...landed.slice(3)];
    assert.deepStrictEqual(hiddenIn("fold-live", headed), ["inside"]);
  });

  it("keeps a fold on its heading when a heading of the same words lands above it", () => {
    const note = [h2("first", "Notes"), p("body", "a body")];
    toggleFold("fold-twin", "first", note);

    assert.deepStrictEqual(
      hiddenIn("fold-twin", [h2("twin", "Notes"), p("open", "stays open"), ...note]),
      ["body"],
    );
  });

  it("keeps the fold when the heading's text changes, since its id is its key", () => {
    toggleFold("fold-rename", "a", [h2("a", "A"), p("a-body", "a body")]);

    assert.deepStrictEqual(hiddenIn("fold-rename", [h2("a", "A!"), p("a-body", "a body")]), [
      "a-body",
    ]);
  });

  it("lets a deleted heading's fold go on the next toggle", () => {
    const note = [h2("a", "A"), p("a-body", "a body"), h2("b", "B"), p("b-body", "b body")];
    toggleFold("fold-prune", "a", note);
    toggleFold("fold-prune", "b", note.slice(1));

    assert.deepStrictEqual(foldsStore.getState(), { "fold-prune": ["b"] });
  });

  it("folds under the item that was toggled and no other", () => {
    toggleFold("fold-one", "one", [h2("one", "One"), p("one-body", "one body")]);

    assert.deepStrictEqual(foldsStore.getState(), { "fold-one": ["one"] });
    assert.deepStrictEqual(hiddenIn("fold-two", [h2("one", "Two"), p("two-body", "two body")]), []);
  });

  it("opens every fold when the account leaves", () => {
    const note = [h2("a", "A"), p("a-body", "a body")];
    toggleFold("fold-forgotten", "a", note);
    forgetHeadingFolds();

    assert.deepStrictEqual(foldsStore.getState(), {});
    assert.deepStrictEqual(hiddenIn("fold-forgotten", note), []);
  });

  it("keeps none of a heading's words, only its id", () => {
    toggleFold("fold-private", "plan", [h2("plan", "Termination plan for Dana"), p("body", "b")]);

    assert.doesNotMatch(JSON.stringify(foldsStore.getState()), /Termination/u);
  });
});
