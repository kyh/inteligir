import { parseHTML } from "linkedom";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { dropFormValues } from "./drop-form-values.ts";

describe("emptying a copied page's fields", () => {
  it("empties a box whose padded type a browser reads as text", () => {
    const { document } = parseHTML(
      '<!doctype html><html><body><input type=" submit " value="typed"><input type="Submit" value="Send"></body></html>',
    );

    dropFormValues(document);

    assert.deepStrictEqual(
      [...document.querySelectorAll("input")].map((input) => input.getAttribute("value")),
      [null, "Send"],
    );
  });
});
