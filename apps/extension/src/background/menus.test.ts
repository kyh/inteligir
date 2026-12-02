import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { bytesOfDataUrl, MENU_ITEMS, menuAction } from "./menus.ts";

describe("the right-click Save", () => {
  it("offers one item per thing a person points at", () => {
    assert.deepStrictEqual(
      MENU_ITEMS.map((item) => [item.context, item.title]),
      [
        ["page", "Save page"],
        ["page", "Capture visible area"],
        ["page", "Capture full page"],
        ["page", "Capture an area"],
        ["link", "Save link"],
        ["image", "Save image"],
      ],
    );
  });

  it("captures the page as a screenshot of what shows, all of it or an area dragged over", async () => {
    assert.deepStrictEqual(await menuAction({ menuItemId: "capture-visible" }), {
      area: "visible",
      kind: "shot",
    });
    assert.deepStrictEqual(await menuAction({ menuItemId: "capture-full" }), {
      area: "full",
      kind: "shot",
    });
    assert.deepStrictEqual(await menuAction({ menuItemId: "capture-area" }), {
      area: "area",
      kind: "shot",
    });
  });

  it("reads the tab for a page", async () => {
    assert.deepStrictEqual(await menuAction({ menuItemId: "save-page" }), { kind: "page" });
  });

  it("saves a link or a web picture by the address the click names, and nothing off the web", async () => {
    assert.deepStrictEqual(
      await menuAction({ linkUrl: "https://example.test/a", menuItemId: "save-link" }),
      {
        kind: "address",
        url: "https://example.test/a",
      },
    );
    assert.deepStrictEqual(
      await menuAction({ linkUrl: "mailto:someone@example.test", menuItemId: "save-link" }),
      {
        kind: "unsupported",
      },
    );
    assert.deepStrictEqual(
      await menuAction({ menuItemId: "save-image", srcUrl: "https://example.test/i.png" }),
      {
        kind: "image",
        url: "https://example.test/i.png",
      },
    );
    assert.deepStrictEqual(
      await menuAction({ menuItemId: "save-image", srcUrl: "blob:https://example.test/1" }),
      {
        kind: "unsupported",
      },
    );
    assert.deepStrictEqual(await menuAction({ menuItemId: "something-else" }), {
      kind: "unsupported",
    });
  });

  it("saves a picture a page drew from its own bytes by those bytes", async () => {
    assert.deepStrictEqual(
      await menuAction({ menuItemId: "save-image", srcUrl: "data:image/png;base64,iVBORw0KGgo=" }),
      {
        bytes: Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        kind: "picture",
      },
    );
  });
});

describe("a data: address's bytes", () => {
  it("are its base64, or its percent-encoded body byte for byte, a binary escape included", async () => {
    assert.deepStrictEqual(
      await bytesOfDataUrl("data:image/png;base64,iVBORw0KGgo="),
      Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
    assert.deepStrictEqual(
      await bytesOfDataUrl("data:image/png,%89PNG%0D%0A"),
      Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]),
    );
    assert.deepStrictEqual(
      await bytesOfDataUrl("data:image/svg+xml,<svg>é</svg>"),
      Uint8Array.from(new TextEncoder().encode("<svg>é</svg>")),
    );
  });

  it("are its base64 with its escapes decoded, as the picture the browser draws", async () => {
    const signature = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    assert.deepStrictEqual(await bytesOfDataUrl("data:image/png;base64,iVBORw0KGgo%3D"), signature);
    assert.deepStrictEqual(
      await bytesOfDataUrl("data:image/png;base64,iVBOR%0Aw0KGgo="),
      signature,
    );
    assert.deepStrictEqual(
      await menuAction({
        menuItemId: "save-image",
        srcUrl: "data:image/png;base64,iVBORw0KGgo%3D",
      }),
      { bytes: signature, kind: "picture" },
    );
  });

  it("are a large run of plain text whole, past what a call's arguments hold", async () => {
    const run = "a".repeat(200_000);
    assert.deepStrictEqual(
      await bytesOfDataUrl(`data:image/svg+xml;utf8,<svg>${run}</svg>`),
      Uint8Array.from(new TextEncoder().encode(`<svg>${run}</svg>`)),
    );
  });

  it("are a stray % as the byte it spells, as the browser reads it", async () => {
    assert.deepStrictEqual(
      await bytesOfDataUrl("data:image/png,100%"),
      Uint8Array.from(new TextEncoder().encode("100%")),
    );
  });

  it("are none for a body that is not one", async () => {
    assert.strictEqual(await bytesOfDataUrl("data:image/png;base64,***"), null);
    assert.strictEqual(await bytesOfDataUrl("data:image/png;base64,iVBORw0KGgo%"), null);
    assert.strictEqual(await bytesOfDataUrl("https://example.test/i.png"), null);
  });
});
