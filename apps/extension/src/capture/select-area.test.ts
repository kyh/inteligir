import { afterEach, describe, expect, it } from "vitest";

import { AREA_HINT, selectArea } from "./select-area.ts";

afterEach(() => {
  document.documentElement.querySelector(":scope > div")?.remove();
});

const overlay = () => {
  const host = document.documentElement.querySelector(":scope > div");
  const shade = host?.shadowRoot?.querySelector(".shade");

  if (!(shade instanceof HTMLElement)) {
    throw new TypeError("no overlay to drag over");
  }

  return shade;
};

const pointer = (type: string, x: number, y: number) =>
  new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });

const drag = (shade: HTMLElement, from: [number, number], to: [number, number]) => {
  shade.dispatchEvent(pointer("pointerdown", ...from));
  shade.dispatchEvent(pointer("pointermove", ...to));
  shade.dispatchEvent(pointer("pointerup", ...to));
};

describe("an area dragged over", () => {
  it("covers the page with a hint, and answers the box dragged whichever way, then leaves", async () => {
    const picked = selectArea(document, window);
    const shade = overlay();
    expect(shade.textContent).toContain(AREA_HINT);
    drag(shade, [300, 200], [100, 50]);
    await expect(picked).resolves.toStrictEqual({
      height: 150,
      viewportWidth: window.innerWidth,
      width: 200,
      x: 100,
      y: 50,
    });
    expect(document.documentElement.querySelector(":scope > div")).toBeNull();
  });

  it("waits on past a click too small to be a box", async () => {
    const picked = selectArea(document, window);
    const shade = overlay();
    drag(shade, [10, 10], [12, 11]);
    drag(shade, [10, 10], [60, 40]);
    await expect(picked).resolves.toMatchObject({ height: 30, width: 50 });
  });

  it("answers nothing as Esc is pressed, and stops listening to the page's keys", async () => {
    const picked = selectArea(document, window);
    overlay();
    window.dispatchEvent(new KeyboardEvent("keydown", { cancelable: true, key: "Escape" }));
    await expect(picked).resolves.toBeNull();
    const later = new KeyboardEvent("keydown", { cancelable: true, key: "Escape" });
    window.dispatchEvent(later);
    expect(later.defaultPrevented).toBe(false);
  });
});
