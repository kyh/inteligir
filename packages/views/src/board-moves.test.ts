import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { newDef } from "@repo/contract/workspace/properties";
import { noteFixture } from "@repo/contract/test-support/workspace-files.test-utils";

import { isDroppable, movedCard, newCardIn } from "./board-moves.ts";

const TAGS = newDef("Tags", "multi_select");
const STAGE = newDef("Stage", "select");
const DONE = newDef("Done", "checkbox");

const column = (label: string) => ({ key: label.toLowerCase(), label });

const UNSET = { key: null, label: "No Stage" };

describe("a card moved between a board's columns", () => {
  it("takes the column's option, or loses its value in the column of files with none", () => {
    const file = noteFixture({ properties: { stage: "Idea" } });

    assert.deepStrictEqual(movedCard(STAGE, file, "idea", column("Doing")), {
      base: "Idea",
      key: "stage",
      op: "property",
      value: "Doing",
    });
    assert.deepStrictEqual(movedCard(STAGE, file, "idea", UNSET), {
      base: "Idea",
      key: "stage",
      op: "property",
    });
  });

  it("swaps one option of a multi-select for another, keeping the rest", () => {
    const moved = (
      tags: readonly string[],
      from: string | null,
      to: typeof UNSET | ReturnType<typeof column>,
    ) => movedCard(TAGS, noteFixture({ properties: { Tags: [...tags] } }), from, to).value;

    assert.deepStrictEqual(moved(["Art", "Music"], "art", column("Film")), ["Music", "Film"]);
    assert.deepStrictEqual(moved(["Art", "Music"], "art", UNSET), ["Music"]);
    assert.strictEqual(moved(["Art"], "art", UNSET), undefined);
    assert.deepStrictEqual(moved([], null, column("Art")), ["Art"]);
  });

  it("holds an option once when the card was already in that column too", () => {
    const file = noteFixture({ properties: { Tags: ["Art", "Film"] } });

    assert.deepStrictEqual(movedCard(TAGS, file, "art", column("Film")).value, ["Film"]);
  });

  it("ticks and unticks a checkbox", () => {
    const file = noteFixture({ properties: { Done: true } });

    assert.strictEqual(
      movedCard(DONE, file, "true", { key: "false", label: "Unchecked" }).value,
      false,
    );
    assert.strictEqual(
      movedCard(DONE, file, "false", { key: "true", label: "Checked" }).value,
      true,
    );
  });

  it("moves only between columns a drop can set", () => {
    assert.deepStrictEqual(
      [TAGS, STAGE, DONE, newDef("Due", "date"), newDef("Points", "number")].map(isDroppable),
      [true, true, true, false, false],
    );
  });
});

describe(newCardIn.name, () => {
  it("starts a note with its column's value, and with nothing in the column of files with none", () => {
    assert.partialDeepStrictEqual(newCardIn(STAGE, column("Doing")), {
      key: "Stage",
      value: "Doing",
    });
    assert.partialDeepStrictEqual(newCardIn(TAGS, column("Art")), { key: "Tags", value: ["Art"] });
    assert.strictEqual(newCardIn(STAGE, UNSET), null);
  });
});
