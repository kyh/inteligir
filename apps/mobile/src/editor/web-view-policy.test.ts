import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadVerdict, openWindowVerdict } from "./web-view-policy.ts";

const PAGE =
  "file:///private/var/containers/Bundle/Application/A/Inteligir.app/www.bundle/0a1b.html";

const UPDATE_PAGE =
  "file:///var/mobile/Containers/Data/Application/B/Workspace/Application%20Support/.expo-internal/c2d3/www.bundle/0a1b.html";

const DEV_PAGE =
  "http://192.168.1.20:8081/_expo/@dom/note-page.tsx?file=file:///repo/note-page.tsx";

describe("what the note page's web view may load", () => {
  it("loads the page wherever the app or an update keeps it, as it opens or reloads", () => {
    for (const url of [PAGE, UPDATE_PAGE]) {
      assert.deepStrictEqual(
        loadVerdict({ isTopFrame: true, navigationType: "other", url }, false),
        {
          kind: "allow",
        },
      );
      assert.deepStrictEqual(
        loadVerdict({ isTopFrame: true, navigationType: "reload", url }, false),
        { kind: "allow" },
      );
    }
  });

  it("loads the dev server's page only in a dev build", () => {
    const request = { isTopFrame: true, navigationType: "other", url: DEV_PAGE } as const;
    assert.deepStrictEqual(loadVerdict(request, true), { kind: "allow" });
    assert.deepStrictEqual(loadVerdict(request, false), { kind: "refuse" });
  });

  it("loads child frames only the page itself makes", () => {
    assert.deepStrictEqual(
      loadVerdict({ isTopFrame: false, navigationType: "other", url: "about:srcdoc" }, false),
      { kind: "allow" },
    );

    for (const url of ["https://example.com/", PAGE]) {
      assert.deepStrictEqual(
        loadVerdict({ isTopFrame: false, navigationType: "other", url }, true),
        {
          kind: "refuse",
        },
      );
    }
  });

  it("hands a followed web link to Safari and refuses every other page", () => {
    assert.deepStrictEqual(
      loadVerdict(
        { isTopFrame: true, navigationType: "click", url: "https://example.com/a" },
        false,
      ),
      { kind: "open-outside", url: "https://example.com/a" },
    );

    for (const url of [
      "about:blank",
      "file:///etc/passwd",
      "inteligir://file/a",
      "tel:5551234",
      ["javascript", "alert(1)"].join(":"),
    ]) {
      assert.deepStrictEqual(
        loadVerdict({ isTopFrame: true, navigationType: "click", url }, false),
        {
          kind: "refuse",
        },
      );
    }

    for (const navigationType of ["formsubmit", "backforward", "formresubmit"] as const) {
      assert.deepStrictEqual(loadVerdict({ isTopFrame: true, navigationType, url: PAGE }, false), {
        kind: "refuse",
      });
    }

    assert.deepStrictEqual(
      loadVerdict(
        { isTopFrame: true, navigationType: "other", url: "https://example.com/" },
        false,
      ),
      { kind: "refuse" },
    );
    assert.deepStrictEqual(openWindowVerdict("http://example.com/"), {
      kind: "open-outside",
      url: "http://example.com/",
    });
    assert.deepStrictEqual(openWindowVerdict("file:///etc/passwd"), { kind: "refuse" });
  });
});
