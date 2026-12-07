import { parseHTML } from "linkedom";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { AREA_HINT, selectArea } from "./select-area.ts";

const VIEWPORT_WIDTH = 1280;

const tab = () => {
  const page = parseHTML("<!doctype html><html><head></head><body></body></html>");
  const keys = new EventTarget();

  const win = Object.assign(keys, {
    innerWidth: VIEWPORT_WIDTH,
    requestAnimationFrame: (frame: FrameRequestCallback) => {
      setTimeout(() => {
        frame(0);
      }, 0);

      return 0;
    },
  });

  const pointer = (type: string, x: number, y: number) =>
    Object.assign(new page.Event(type, { bubbles: true, cancelable: true }), {
      clientX: x,
      clientY: y,
    });

  const drag = (shade: Element, from: [number, number], to: [number, number]) => {
    shade.dispatchEvent(pointer("pointerdown", ...from));
    shade.dispatchEvent(pointer("pointermove", ...to));
    shade.dispatchEvent(pointer("pointerup", ...to));
  };

  return { doc: page.document, drag, win };
};

const hostOf = (doc: Document) => {
  const host = doc.documentElement.lastElementChild;

  return host?.tagName === "DIV" ? host : null;
};

const overlay = (doc: Document) => {
  const shade = hostOf(doc)?.shadowRoot?.querySelector(".shade");

  if (shade === null || shade === undefined) {
    throw new TypeError("no overlay to drag over");
  }

  return shade;
};

const escape = () => Object.assign(new Event("keydown", { cancelable: true }), { key: "Escape" });

describe("an area dragged over", () => {
  it("covers the page with a hint, and answers the box dragged whichever way, then leaves", async () => {
    const { doc, drag, win } = tab();
    const picked = selectArea(doc, win);
    const shade = overlay(doc);
    assert.ok(shade.textContent.includes(AREA_HINT));
    drag(shade, [300, 200], [100, 50]);
    assert.deepStrictEqual(await picked, {
      kind: "picked",
      pick: { height: 150, viewportWidth: VIEWPORT_WIDTH, width: 200, x: 100, y: 50 },
    });
    assert.strictEqual(hostOf(doc), null);
  });

  it("waits on past a click too small to be a box", async () => {
    const { doc, drag, win } = tab();
    const picked = selectArea(doc, win);
    const shade = overlay(doc);
    drag(shade, [10, 10], [12, 11]);
    drag(shade, [10, 10], [60, 40]);
    assert.partialDeepStrictEqual(await picked, { pick: { height: 30, width: 50 } });
  });

  it("answers cancelled as Esc is pressed, and stops listening to the page's keys", async () => {
    const { doc, win } = tab();
    const picked = selectArea(doc, win);
    overlay(doc);
    win.dispatchEvent(escape());
    assert.deepStrictEqual(await picked, { kind: "cancelled" });
    const later = escape();
    win.dispatchEvent(later);
    assert.strictEqual(later.defaultPrevented, false);
  });

  it("answers cancelled at once on a tab already selecting, and leaves the first overlay alone", async () => {
    const { doc, drag, win } = tab();
    const first = selectArea(doc, win);
    const shade = overlay(doc);
    assert.deepStrictEqual(await selectArea(doc, win), { kind: "cancelled" });
    assert.strictEqual(
      [...doc.documentElement.children].filter((child) => child.tagName === "DIV").length,
      1,
    );
    drag(shade, [10, 10], [60, 40]);
    assert.partialDeepStrictEqual(await first, { kind: "picked" });
    assert.strictEqual(hostOf(doc), null);
  });
});
