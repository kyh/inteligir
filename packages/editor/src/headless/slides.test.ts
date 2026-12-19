import assert from "node:assert/strict";
import { it } from "node:test";

import { slidesOf } from "./slides.ts";

const block = (type: string, text: string) => ({ text, type });

it("starts a slide at each heading 1 and at a divider, which it leaves out", () => {
  const slides = slidesOf([
    block("p", "Cover"),
    block("h1", "One"),
    block("p", "a"),
    block("h2", "still one"),
    block("hr", ""),
    block("p", "after the divider"),
    block("h1", "Two"),
    block("hr", ""),
  ]);

  assert.deepStrictEqual(
    slides.map((slide) => slide.map((shown) => shown.text)),
    [["Cover"], ["One", "a", "still one"], ["after the divider"], ["Two"]],
  );
});

it("has no slides for an empty note", () => {
  assert.deepStrictEqual(slidesOf([]), []);
});
