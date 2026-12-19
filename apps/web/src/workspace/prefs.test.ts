import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SIDEBAR_MAX_WIDTH } from "@repo/ui/lib/sidebar-bounds";

import { APPEARANCE_DEFAULTS } from "./appearance-options.ts";
import { accountPrefsSchema, devicePrefsSchema, windowLayoutSchema } from "./prefs.ts";

describe("prefs with nothing stored", () => {
  it("read every field as its default", () => {
    assert.deepStrictEqual(devicePrefsSchema.parse({}), {
      appearance: APPEARANCE_DEFAULTS,
      spellcheck: true,
      theme: "system",
    });
    assert.deepStrictEqual(windowLayoutSchema.parse({}), {
      workspaceSort: "saved",
      panelOpen: false,
      panelWidth: 320,
      railClosed: [],
      railOpen: true,
      railWidth: 260,
    });
    assert.deepStrictEqual(accountPrefsSchema.parse({}), { accountId: null });
  });
});

describe("prefs already stored", () => {
  it("read field by field, a field they cannot read as that field's default", () => {
    assert.deepStrictEqual(
      devicePrefsSchema.parse({
        appearance: { font: "serif", size: "huge" },
        spellcheck: false,
        theme: "sepia",
      }),
      { appearance: { ...APPEARANCE_DEFAULTS, font: "serif" }, spellcheck: false, theme: "system" },
    );
    assert.deepStrictEqual(
      windowLayoutSchema.parse({
        workspaceSort: "size",
        panelOpen: "yes",
        panelWidth: 280.4,
        railClosed: ["work"],
        railOpen: false,
        railWidth: 9999,
      }),
      {
        workspaceSort: "saved",
        panelOpen: false,
        panelWidth: 280,
        railClosed: ["work"],
        railOpen: false,
        railWidth: SIDEBAR_MAX_WIDTH,
      },
    );
    assert.deepStrictEqual(accountPrefsSchema.parse({ accountId: 7 }), { accountId: null });
  });

  it("refuse a blob that is no object, which leaves every default", () => {
    assert.strictEqual(windowLayoutSchema.safeParse("wide").success, false);
  });
});
