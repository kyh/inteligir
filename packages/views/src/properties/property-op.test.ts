import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { propertyOp } from "./property-op.ts";

describe("a property's write to a file", () => {
  it("writes over the value shown, under the key the file holds", () => {
    const properties = { Owner: "Ana" };
    assert.deepStrictEqual(
      [
        propertyOp(properties, "owner", "Bo"),
        propertyOp(properties, "Done", true),
        propertyOp(properties, "Owner", null),
      ],
      [
        { base: "Ana", key: "Owner", op: "property", value: "Bo" },
        { key: "Done", op: "property", value: true },
        { base: "Ana", key: "Owner", op: "property" },
      ],
    );
  });
});
