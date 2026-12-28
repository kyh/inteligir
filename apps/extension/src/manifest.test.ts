import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { extensionManifest } from "./manifest.ts";

const STORE = extensionManifest("1.0.0", { store: true });
const DEV = extensionManifest("1.0.0", { store: false });

describe("the manifest", () => {
  it("carries the key everywhere but in the store, which refuses one", () => {
    assert.ok(!("key" in STORE));
    assert.ok("key" in DEV);
  });

  it("reaches no site until the person names theirs, and one on this machine in a dev build alone", () => {
    assert.ok(!("host_permissions" in STORE));
    assert.deepStrictEqual(STORE.optional_host_permissions, ["https://*/*"]);
    assert.deepStrictEqual(DEV.optional_host_permissions, ["https://*/*", "http://localhost/*"]);
  });
});
