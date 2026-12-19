import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";

import { cloudOrigin } from "./connection.ts";

const NAMED = "cloud-origin";

beforeEach(() => {
  fakeBrowser.reset();
});

describe("the cloud a build saves to", () => {
  it("is the production site in a store build, whatever its storage names", async () => {
    await browser.storage.local.set({ [NAMED]: "http://localhost:51234" });
    assert.strictEqual(await cloudOrigin(true), "https://www.inteligir.com");
  });

  it("is `pnpm dev:web`'s app in the dev build, or the local app its storage names", async () => {
    assert.strictEqual(await cloudOrigin(false), "http://localhost:5174");
    await browser.storage.local.set({ [NAMED]: "http://localhost:51234" });
    assert.strictEqual(await cloudOrigin(false), "http://localhost:51234");
  });

  it("is never a site the dev build's one host does not reach", async () => {
    for (const named of [
      "https://www.inteligir.com",
      "https://localhost:5174",
      "http://127.0.0.1:5174",
      "http://localhost.evil.example:5174",
      "http://localhost:5174/workspace",
      5174,
    ]) {
      await browser.storage.local.set({ [NAMED]: named });
      assert.strictEqual(await cloudOrigin(false), "http://localhost:5174", String(named));
    }
  });
});
