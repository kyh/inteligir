import assert from "node:assert/strict";
import { it } from "node:test";

import { slugOf } from "./person-slug.ts";

it("names somebody after their address, in what a database's name can hold", () => {
  const slugs = [
    ["Ada.Lovelace+notes@example.com", "ada-lovelace"],
    ["_bo_@example.com", "bo"],
    ["a.very.long.address@example.com", "a-very-long-addr"],
    ["a.very.long.add.ress@example.com", "a-very-long-add"],
    ["李@example.com", "vault"],
  ] as const;

  for (const [email, slug] of slugs) {
    assert.strictEqual(slugOf(email), slug);
  }
});
