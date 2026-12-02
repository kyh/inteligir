import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { APPEARANCE_DEFAULTS, EDITOR_FONTS, appearanceTokens } from "./appearance-options.ts";

describe("the appearance dials", () => {
  it("leave every token to the stylesheet at their defaults", () => {
    const tokens = appearanceTokens(APPEARANCE_DEFAULTS);
    assert.deepStrictEqual(tokens.map((entry) => entry.token).toSorted(), [
      "--editor-font",
      "--editor-line-height",
      "--editor-size",
      "--editor-width",
    ]);
    assert.deepStrictEqual(
      tokens.filter((entry) => entry.css !== null),
      [],
    );
  });

  it("set a chosen option's css on its own dial's token alone", () => {
    const serif = EDITOR_FONTS.find((option) => option.value === "serif");
    assert.ok(
      appearanceTokens({ ...APPEARANCE_DEFAULTS, font: "serif" }).some(
        ({ css, token }) => token === "--editor-font" && css === serif?.css,
      ),
    );
    assert.strictEqual(
      appearanceTokens({ ...APPEARANCE_DEFAULTS, font: "serif" }).filter(
        (entry) => entry.css !== null,
      ).length,
      1,
    );
  });
});
