import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";

import { uuidV7 } from "./uuid-v7.ts";

const v7 = z.uuidv7();

describe("a minted id", () => {
  it("is a UUIDv7 whose first six bytes are the time, so ids sort as they were made", () => {
    const at = Date.UTC(2026, 9, 1, 12, 30);
    const extremes = [new Uint8Array(16), new Uint8Array(16).fill(0xff)];

    for (const random of extremes) {
      const id = uuidV7(at, random);
      assert.strictEqual(v7.validate(id), true, id);
      assert.strictEqual(Number.parseInt(id.replaceAll("-", "").slice(0, 12), 16), at);
    }

    const earlier = uuidV7(at, new Uint8Array(16).fill(0xff));
    const later = uuidV7(at + 1, new Uint8Array(16));
    assert.strictEqual(earlier < later, true);
  });

  it("refuses random bytes of any other length", () => {
    assert.throws(() => uuidV7(0, new Uint8Array(15)), RangeError);
  });
});
