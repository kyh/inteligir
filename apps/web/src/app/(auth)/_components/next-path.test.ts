import assert from "node:assert/strict";
import { test } from "node:test";

import { safeNextPath } from "./next-path.ts";

test("preserves internal destinations, query parameters and fragments", () => {
  assert.equal(safeNextPath("/dashboard?tab=keys#latest"), "/dashboard?tab=keys#latest");
  assert.equal(safeNextPath("/share?url=a"), "/share?url=a");
});

test("rejects external redirects after browser URL normalization", () => {
  for (const path of [
    undefined,
    "",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\n/evil.example",
    "/\t/evil.example",
    ["/dashboard", "/share"],
  ]) {
    assert.equal(safeNextPath(path), "/dashboard", `Unsafe destination: ${JSON.stringify(path)}`);
  }
});
