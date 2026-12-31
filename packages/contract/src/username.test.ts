import assert from "node:assert/strict";
import { it } from "node:test";

import { usernameSchema } from "./username.ts";

it("is 3 to 16 characters that are safe in an address, and none the site needs itself", () => {
  for (const name of ["kyh", "ada-lovelace", "123", "a".repeat(16)]) {
    assert.strictEqual(usernameSchema.parse(name), name);
  }

  assert.strictEqual(usernameSchema.parse(" Ada "), "ada");

  for (const name of ["ab", "a".repeat(17), "a_b", "-ada", "ada-", "a--b", "a/b", "adä", "admin"]) {
    assert.ok(!usernameSchema.safeParse(name).success, name);
  }
});
