import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { photoName, photoResize, photoType } from "./photo-plan.ts";

describe("what a photo becomes", () => {
  for (const [picked, type] of [
    ["image/png", "image/png"],
    ["IMAGE/PNG", "image/png"],
    ["image/jpeg", "image/jpeg"],
    ["image/heic", "image/jpeg"],
    [undefined, "image/jpeg"],
    [null, "image/jpeg"],
  ] as const) {
    it(`takes ${picked} as ${type}`, () => {
      assert.strictEqual(photoType(picked), type);
    });
  }

  it("names the file by its type", () => {
    const takenAt = new Date(2026, 10, 6, 9, 5, 7);
    assert.strictEqual(photoName(takenAt, "image/jpeg"), "Photo 2026-11-06 09.05.07.jpg");
    assert.strictEqual(photoName(takenAt, "image/png"), "Photo 2026-11-06 09.05.07.png");
  });

  it("scales the long edge down to 2048, and never up", () => {
    assert.deepStrictEqual(photoResize(4096, 2048), { height: 1024, width: 2048 });
    assert.strictEqual(photoResize(2048, 1000), null);
  });
});
