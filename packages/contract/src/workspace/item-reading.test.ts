import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { blankItemFields, stubFields } from "./item-makes.ts";
import { readingAfter, takesRead, withReading } from "./item-reading.ts";
import type { Reading, ReadingEvent } from "./item-reading.ts";
import { workspaceItemFieldsSchema } from "./workspace-item.ts";
import type { WorkspaceItemFields } from "./workspace-item.ts";
import { paragraph } from "../test-support/workspace-items.test-utils.ts";

const AT = 1_700_000_000_000;
const LATER = AT + 60_000;
const WHY = "The page answered 404: it may have moved.";

const NONE: Reading = { state: "none" };
const WAITING: Reading = { at: null, state: "pending" };
const AGAIN: Reading = { at: AT, state: "pending" };
const READ: Reading = { at: AT, state: "read" };
const FAILED: Reading = { at: AT, error: WHY, state: "failed" };

const ASKED: ReadingEvent = { kind: "asked" };
const LANDED: ReadingEvent = { at: LATER, kind: "read" };
const BROKE: ReadingEvent = { at: LATER, error: "Timed out.", kind: "failed" };

const linkWith = (reading: Reading) =>
  ({
    ...stubFields({ parentId: null, savedAt: AT, url: "https://example.com/a" }),
    reading,
  }) satisfies WorkspaceItemFields;

const landed = (reading: Reading, event: ReadingEvent) =>
  withReading(linkWith(reading), event).reading;

describe("a saved page's reading", () => {
  it("is one value an item's fields hold, and no other pairing of its parts", () => {
    for (const reading of [NONE, WAITING, AGAIN, READ, FAILED]) {
      assert.deepStrictEqual(workspaceItemFieldsSchema.parse(linkWith(reading)).reading, reading);
    }

    for (const reading of [
      { at: AT, state: "failed" },
      { at: AT, error: "", state: "failed" },
      { at: null, state: "read" },
      { state: "filled" },
    ]) {
      assert.strictEqual(workspaceItemFieldsSchema.validate({ ...linkWith(NONE), reading }), false);
    }

    assert.deepStrictEqual(
      workspaceItemFieldsSchema.parse({
        ...linkWith(NONE),
        reading: { at: AT, error: WHY, state: "read" },
      }).reading,
      READ,
    );
    assert.deepStrictEqual(
      workspaceItemFieldsSchema.parse({ ...linkWith(NONE), reading: { at: AT, state: "none" } })
        .reading,
      NONE,
    );
  });

  it("waits once asked, keeping when it was last read, and lands a reading or its failure", () => {
    assert.deepStrictEqual(landed(NONE, ASKED), WAITING);
    assert.deepStrictEqual(landed(READ, ASKED), AGAIN);
    assert.deepStrictEqual(landed(FAILED, ASKED), AGAIN);
    assert.deepStrictEqual(landed(WAITING, LANDED), { at: LATER, state: "read" });
    assert.deepStrictEqual(landed(WAITING, BROKE), {
      at: LATER,
      error: "Timed out.",
      state: "failed",
    });
    assert.deepStrictEqual(landed(FAILED, LANDED), { at: LATER, state: "read" });
  });

  it("lands nothing on a note, and no failure over a read", () => {
    const note = blankItemFields(AT);
    assert.deepStrictEqual(withReading(note, LANDED), note);
    assert.deepStrictEqual(withReading(note, BROKE), note);
    assert.deepStrictEqual(readingAfter(READ, BROKE), READ);
  });

  it("takes a device's read that found an article, only while it waits or failed with none of its own", () => {
    const found = { article: [paragraph("p1", "Read.")] };

    const takers = [NONE, WAITING, AGAIN, READ, FAILED].filter((reading) =>
      takesRead(reading, false, found),
    );

    assert.deepStrictEqual(takers, [WAITING, AGAIN, FAILED]);
    assert.strictEqual(takesRead(WAITING, true, found), false);
    assert.strictEqual(takesRead(WAITING, false, { article: [] }), false);
  });
});
