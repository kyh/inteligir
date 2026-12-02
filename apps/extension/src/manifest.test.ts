import { EXTENSION_PUBLIC_KEY } from "@repo/contract/extension/extension-identity";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { extensionManifest, flavorOfMode } from "./manifest.ts";

describe("the manifest", () => {
  it("carries the key, a local app's site and the fixture pages' host in the dev build", () => {
    const dev = extensionManifest("dev", "0.6.0");
    assert.partialDeepStrictEqual(dev, {
      host_permissions: ["http://localhost/*"],
      key: EXTENSION_PUBLIC_KEY,
    });
    assert.deepStrictEqual(dev.host_permissions, ["http://localhost/*"]);
  });

  it("names the production site as its one host in the store builds, and the key in the unpacked one alone", () => {
    const store = extensionManifest("store", "0.6.0");
    assert.strictEqual("key" in store, false);
    assert.deepStrictEqual(store.host_permissions, ["https://www.inteligir.com/*"]);
    const unpacked = extensionManifest("store-unpacked", "0.6.0");
    assert.partialDeepStrictEqual(unpacked, { key: EXTENSION_PUBLIC_KEY });
    assert.deepStrictEqual(unpacked.host_permissions, ["https://www.inteligir.com/*"]);
  });

  it("asks for activeTab and the site's cookies, never every site, and runs on the Chrome that has `browser`", () => {
    for (const flavor of ["dev", "store", "store-unpacked"] as const) {
      const manifest = extensionManifest(flavor, "0.6.0");
      assert.deepStrictEqual(
        manifest.permissions,
        ["activeTab", "alarms", "contextMenus", "cookies", "scripting", "storage"],
        flavor,
      );
      assert.ok(!JSON.stringify(manifest).includes("<all_urls>"), flavor);
      assert.strictEqual(manifest.minimum_chrome_version, "148", flavor);
    }
  });

  it("names the welcome page as its options in every build, so the browser can open it again", () => {
    for (const flavor of ["dev", "store", "store-unpacked"] as const) {
      assert.deepStrictEqual(
        extensionManifest(flavor, "0.6.0").options_ui,
        {
          open_in_tab: true,
          page: "welcome.html",
        },
        flavor,
      );
    }
  });

  it("names no page that may message it, in any build", () => {
    for (const flavor of ["dev", "store", "store-unpacked"] as const) {
      assert.ok(!("externally_connectable" in extensionManifest(flavor, "0.6.0")), flavor);
    }
  });

  it("binds capturing an area to a shortcut the person can change, beside opening the popup", () => {
    assert.deepStrictEqual(extensionManifest("store", "0.6.0").commands, {
      _execute_action: {},
      "capture-area": {
        description: "Capture an area of the page",
        suggested_key: { default: "Alt+Shift+S" },
      },
    });
  });
});

describe("a build's flavor", () => {
  it("is the store's for --mode store, and the dev build's for any other mode", () => {
    assert.strictEqual(flavorOfMode("store"), "store");
    assert.strictEqual(flavorOfMode("development"), "dev");
    assert.strictEqual(flavorOfMode("production"), "dev");
    assert.strictEqual(flavorOfMode("test"), "dev");
  });
});
