import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { refusedAttribute, refusedElement } from "@repo/editor/lib/inert-svg";

const SVG = "http://www.w3.org/2000/svg";
const XHTML = "http://www.w3.org/1999/xhtml";

describe("what a drawing keeps of its markup", () => {
  it("keeps its shapes, styles and fragment references", () => {
    for (const name of ["svg", "g", "path", "rect", "use", "marker", "defs", "text"]) {
      assert.strictEqual(refusedElement(SVG, name), false, name);
    }

    for (const [localName, value] of [
      ["style", "max-width:100%"],
      ["marker-end", "url(#m)"],
      ["href", "#m"],
      ["style", "rx:var(--_r)"],
    ] as const) {
      assert.strictEqual(refusedAttribute({ localName, value }), false, `${localName}=${value}`);
    }
  });

  it("takes out every script, handler, html island, stylesheet and animation", () => {
    for (const name of ["script", "foreignObject", "style", "set", "animate", "animateMotion"]) {
      assert.strictEqual(refusedElement(SVG, name), true, name);
    }

    for (const localName of ["onclick", "onload", "ONLOAD"]) {
      assert.strictEqual(refusedAttribute({ localName, value: "x()" }), true, localName);
    }
  });

  it("takes out every reference that leaves the drawing", () => {
    for (const [localName, value] of [
      ["href", "https://example.com/"],
      ["href", " https://example.com/i.png"],
      ["fill", "url(https://example.com/p.svg#g)"],
      ["style", "fill: url( '//example.com/x')"],
    ] as const) {
      assert.strictEqual(refusedAttribute({ localName, value }), true, `${localName}=${value}`);
    }
  });

  it("takes out every element outside the svg namespace, whatever its name", () => {
    for (const name of ["img", "iframe", "meta", "link", "rect"]) {
      assert.strictEqual(refusedElement(XHTML, name), true, name);
    }

    assert.strictEqual(refusedElement(null, "rect"), true);
  });
});
