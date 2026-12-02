import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import fontkit from "@pdf-lib/fontkit";
import { StandardFonts } from "pdf-lib";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { matchFace, standardFor, systemFontChooser } from "./system-fonts.ts";

const fontFile = (name: string) =>
  new Uint8Array(
    readFileSync(fileURLToPath(import.meta.resolve(`pdfjs-dist/standard_fonts/${name}.ttf`))),
  );

const REGULAR = fontFile("LiberationSans-Regular");
const BOLD = fontFile("LiberationSans-Bold");

const collectionOf = (fonts: readonly Uint8Array[]) => {
  const header = 12 + fonts.length * 4;
  const size = fonts.reduce((total, font) => total + font.length, header);
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x74_74_63_66);
  view.setUint32(4, 0x00_01_00_00);
  view.setUint32(8, fonts.length);
  let base = header;

  for (const [index, font] of fonts.entries()) {
    out.set(font, base);
    view.setUint32(12 + index * 4, base);
    const tables = view.getUint16(base + 4);

    for (let table = 0; table < tables; table += 1) {
      const at = base + 12 + table * 16 + 8;
      view.setUint32(at, view.getUint32(at) + base);
    }

    base += font.length;
  }

  return out;
};

const face = (postscriptName: string, family: string, style: string, bytes: Uint8Array) => ({
  blob: async () => await Promise.resolve(new Blob([Uint8Array.from(bytes)])),
  family,
  fullName: `${family} ${style}`,
  postscriptName,
  style,
});

const FACTS = { bold: false, fixed: false, italic: false, name: "Calibri", serif: false };

describe("a system font for an edited PDF's words", () => {
  it("names a standard font of the same kind when the computer has none to give", async () => {
    assert.strictEqual(standardFor(null).name, StandardFonts.Helvetica);
    assert.strictEqual(
      standardFor({ ...FACTS, bold: true, serif: true }).name,
      StandardFonts.TimesRomanBold,
    );
    assert.strictEqual(
      standardFor({ ...FACTS, fixed: true, italic: true }).name,
      StandardFonts.CourierOblique,
    );
    assert.deepStrictEqual(
      await systemFontChooser(async () => await Promise.resolve([])).choose(FACTS),
      {
        kind: "standard",
        name: StandardFonts.Helvetica,
      },
    );
  });

  it("matches the PDF's font by its name, then by its family and style", () => {
    const faces = [
      face("Arial-BoldMT", "Arial", "Bold", REGULAR),
      face("ArialMT", "Arial", "Regular", REGULAR),
      face("Georgia", "Georgia", "Regular", REGULAR),
    ];

    assert.strictEqual(matchFace(faces, { ...FACTS, name: "Georgia" })?.postscriptName, "Georgia");
    assert.strictEqual(
      matchFace(faces, { ...FACTS, bold: true, name: "Arial,Bold" })?.postscriptName,
      "Arial-BoldMT",
    );
    assert.strictEqual(matchFace(faces, { ...FACTS, name: "ArialMT" })?.postscriptName, "ArialMT");
    assert.strictEqual(matchFace(faces, FACTS), null);
  });

  it("takes the one face it needs out of a font collection", async () => {
    const collection = collectionOf([REGULAR, BOLD]);

    const chooser = systemFontChooser(
      async () =>
        await Promise.resolve([
          face("LiberationSans", "Liberation Sans", "Regular", collection),
          face("LiberationSans-Bold", "Liberation Sans", "Bold", collection),
        ]),
    );

    const chosen = await chooser.choose({
      ...FACTS,
      bold: true,
      name: "LiberationSans-Bold",
    });

    if (chosen.kind !== "system") {
      throw new Error("no system font was chosen");
    }

    assert.strictEqual(fontkit.create(chosen.bytes).postscriptName, "LiberationSans-Bold");
  });
});
