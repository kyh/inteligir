import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EXTENSION_ID, EXTENSION_ORIGIN, EXTENSION_PUBLIC_KEY } from "./extension-identity.ts";

const A = "a".codePointAt(0) ?? 0;

const idOfKey = (key: string) =>
  Array.from(
    createHash("sha256").update(Buffer.from(key, "base64")).digest("hex").slice(0, 32),
    (digit) => String.fromCodePoint(A + Number.parseInt(digit, 16)),
  ).join("");

describe("the extension's identity", () => {
  it("is the id Chrome derives from the committed key", () => {
    assert.strictEqual(idOfKey(EXTENSION_PUBLIC_KEY), EXTENSION_ID);
  });

  it("calls from the origin a browser names for that id: its scheme and id, with no path", () => {
    assert.strictEqual(EXTENSION_ORIGIN, `chrome-extension://${EXTENSION_ID}`);
  });
});
