import { describe, expect, it } from "vitest";

import { blankItemFields, stubFields } from "./item-makes.ts";
import { readingAfter, takesRead, withReading } from "./item-reading.ts";
import type { Reading, ReadingEvent } from "./item-reading.ts";
import { libraryItemFieldsSchema } from "./library-item.ts";
import type { LibraryItemFields } from "./library-item.ts";
import { paragraph } from "../test-support/library-items.test-utils.ts";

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
    ...stubFields({ parentId: null, savedAt: AT, tags: [], url: "https://example.com/a" }),
    reading,
  }) satisfies LibraryItemFields;

const landed = (reading: Reading, event: ReadingEvent) =>
  withReading(linkWith(reading), event).reading;

describe("a saved page's reading", () => {
  it("is one value an item's fields hold, and no other pairing of its parts", () => {
    for (const reading of [NONE, WAITING, AGAIN, READ, FAILED]) {
      expect(libraryItemFieldsSchema.parse(linkWith(reading)).reading).toStrictEqual(reading);
    }

    for (const reading of [
      { at: AT, state: "failed" },
      { at: AT, error: "", state: "failed" },
      { at: null, state: "read" },
      { state: "filled" },
    ]) {
      expect(libraryItemFieldsSchema.validate({ ...linkWith(NONE), reading })).toBe(false);
    }

    expect(
      libraryItemFieldsSchema.parse({
        ...linkWith(NONE),
        reading: { at: AT, error: WHY, state: "read" },
      }).reading,
    ).toStrictEqual(READ);
    expect(
      libraryItemFieldsSchema.parse({ ...linkWith(NONE), reading: { at: AT, state: "none" } })
        .reading,
    ).toStrictEqual(NONE);
  });

  it("waits once asked, keeping when it was last read, and lands a reading or its failure", () => {
    expect(landed(NONE, ASKED)).toStrictEqual(WAITING);
    expect(landed(READ, ASKED)).toStrictEqual(AGAIN);
    expect(landed(FAILED, ASKED)).toStrictEqual(AGAIN);
    expect(landed(WAITING, LANDED)).toStrictEqual({ at: LATER, state: "read" });
    expect(landed(WAITING, BROKE)).toStrictEqual({
      at: LATER,
      error: "Timed out.",
      state: "failed",
    });
    expect(landed(FAILED, LANDED)).toStrictEqual({ at: LATER, state: "read" });
  });

  it("lands nothing on a note, and no failure over a read", () => {
    const note = blankItemFields(AT);
    expect(withReading(note, LANDED)).toStrictEqual(note);
    expect(withReading(note, BROKE)).toStrictEqual(note);
    expect(readingAfter(READ, BROKE)).toStrictEqual(READ);
  });

  it("takes a device's read that found an article, only while it waits or failed with none of its own", () => {
    const found = { article: [paragraph("p1", "Read.")] };

    const takers = [NONE, WAITING, AGAIN, READ, FAILED].filter((reading) =>
      takesRead(reading, false, found),
    );

    expect(takers).toStrictEqual([WAITING, AGAIN, FAILED]);
    expect(takesRead(WAITING, true, found)).toBe(false);
    expect(takesRead(WAITING, false, { article: [] })).toBe(false);
  });
});
