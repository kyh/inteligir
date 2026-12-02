import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { base64FromBytes, bytesFromBase64 } from "./bytes.ts";

describe(bytesFromBase64.name, () => {
  it("reads back every byte base64FromBytes wrote, the high half included", () => {
    const bytes = Uint8Array.from({ length: 256 }, (_, index) => index);
    assert.deepStrictEqual(bytesFromBase64(base64FromBytes(bytes)), bytes);
    assert.deepStrictEqual(bytesFromBase64(""), new Uint8Array());
  });
});
