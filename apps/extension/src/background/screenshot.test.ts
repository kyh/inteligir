import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cropBox, SHOT_MAX_PIXELS, SHOT_MAX_STOPS, shootFullPage, shotPlan } from "./screenshot.ts";
import type { Frame, PageSize, ShotDeps } from "./screenshot.ts";

const PAGE: PageSize = {
  pixelRatio: 2,
  scrollHeight: 2500,
  scrollY: 300,
  viewportHeight: 1000,
  viewportWidth: 1200,
};

describe("a full page's shot plan", () => {
  it("steps a viewport at a time, the last step flush with the page's foot", () => {
    assert.deepStrictEqual(shotPlan(PAGE), { height: 2500, stops: [0, 1000, 1500] });
  });

  it("is one viewport for a page no taller than its window", () => {
    assert.deepStrictEqual(shotPlan({ ...PAGE, scrollHeight: 600 }), { height: 1000, stops: [0] });
  });

  it("stops at the tallest picture the workspace keeps, and at a bounded number of frames", () => {
    assert.strictEqual(shotPlan({ ...PAGE, scrollHeight: 1_000_000 }).height, SHOT_MAX_PIXELS / 2);
    const tiny = shotPlan({ ...PAGE, pixelRatio: 1, scrollHeight: 1_000_000, viewportHeight: 100 });
    assert.strictEqual(tiny.stops.length, SHOT_MAX_STOPS);
  });
});

describe("an area's crop", () => {
  it("scales the dragged box to the frame's pixels", () => {
    assert.deepStrictEqual(
      cropBox(
        { height: 50, viewportWidth: 1200, width: 100, x: 10, y: 20 },
        { height: 2000, width: 2400 },
      ),
      { height: 100, left: 20, top: 40, width: 200 },
    );
  });

  it("keeps to the frame, and is nothing for a box too small to see", () => {
    assert.deepStrictEqual(
      cropBox(
        { height: 500, viewportWidth: 1200, width: 500, x: 1000, y: 900 },
        { height: 1000, width: 1200 },
      ),
      { height: 100, left: 1000, top: 900, width: 200 },
    );
    assert.strictEqual(
      cropBox(
        { height: 1, viewportWidth: 1200, width: 300, x: 0, y: 0 },
        { height: 1000, width: 1200 },
      ),
      null,
    );
  });
});

interface FakeFrame extends Frame {
  readonly at: number;
}

const tab = (options: { scrollsAway?: number; blank?: boolean } = {}) => {
  let scrolled = PAGE.scrollY;
  const painted: [number, number][] = [];
  const steps: string[] = [];

  const deps: ShotDeps<FakeFrame> = {
    holdStill: async () => {
      steps.push("hold still");
    },
    letGo: async (scrollY) => {
      scrolled = scrollY;
      steps.push(`let go at ${String(scrollY)}`);
    },
    measure: async () => (options.blank === true ? null : PAGE),
    pause: async () => {},
    scrollTo: async (top) => {
      scrolled = top;
      steps.push(`scroll ${String(top)}`);

      return top;
    },
    snap: async () => ({ at: scrolled, height: 2000, width: 2400 }),
    stillShown: async () => options.scrollsAway === undefined || scrolled < options.scrollsAway,
    stitch: async (size, draw) => {
      steps.push(`canvas ${String(size.width)}x${String(size.height)}`);
      await draw((frame, top) => {
        painted.push([frame.at, top]);
      });

      return Uint8Array.from([1]);
    },
  };

  return { deps, painted, steps };
};

describe("a full page's shot", () => {
  it("paints each frame where it scrolled to, holds fixed bars after the first, and scrolls back", async () => {
    const run = tab();
    assert.deepStrictEqual(await shootFullPage(run.deps), Uint8Array.from([1]));
    assert.deepStrictEqual(run.painted, [
      [0, 0],
      [1000, 2000],
      [1500, 3000],
    ]);
    assert.deepStrictEqual(run.steps, [
      "canvas 2400x5000",
      "scroll 0",
      "scroll 1000",
      "hold still",
      "scroll 1500",
      "let go at 300",
    ]);
  });

  it("is nothing for a tab put away mid-shot, or one it could not measure, and scrolls back all the same", async () => {
    const away = tab({ scrollsAway: 1000 });
    assert.strictEqual(await shootFullPage(away.deps), null);
    assert.strictEqual(away.steps.at(-1), "let go at 300");
    assert.strictEqual(await shootFullPage(tab({ blank: true }).deps), null);
  });
});
