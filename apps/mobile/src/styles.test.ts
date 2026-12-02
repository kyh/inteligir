import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import tailwind from "@tailwindcss/postcss";
import postcss from "postcss";
import { compile } from "react-native-css/compiler";
import type { MediaCondition, StyleDescriptor } from "react-native-css/compiler";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";
import { paletteFor } from "#/lib/palette.ts";
import type { Palette } from "#/lib/palette.ts";

const SHEET = path.join(import.meta.dirname, "styles.css");

const SOURCE = readFileSync(SHEET, "utf-8");

const TOKENS = [...SOURCE.matchAll(/--color-(?<token>[a-z-]+):/gu)].flatMap(
  (match) => match.groups?.token ?? [],
);

const isValue = (key: string): key is keyof Palette => Object.hasOwn(paletteFor(false), key);

const VALUES = Object.keys(paletteFor(false)).filter(isValue);

const SIZES = [12, 13, 14, 16, 30] as const;

const cssName = (token: string) =>
  token.replaceAll(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`);

const hex = (value: StyleDescriptor) => {
  const text = z.string().parse(value).toLowerCase();
  const short = /^#(?<r>[0-9a-f])(?<g>[0-9a-f])(?<b>[0-9a-f])$/u.exec(text)?.groups;

  return short === undefined
    ? text
    : `#${short.r}${short.r}${short.g}${short.g}${short.b}${short.b}`;
};

const PROBES = [
  ...TOKENS.map((token) => `bg-${token}`),
  "p-4",
  "rounded-lg",
  "leading-[22px]",
  "placeholder:text-muted-foreground",
  ...SIZES.map((size) => `text-${String(size)}`),
];

const compiled = async () => {
  const source = `${SOURCE}\n@source inline("${PROBES.join(" ")}");\n`;
  const { css } = await postcss([tailwind()]).process(source, { from: SHEET });

  return compile(css, {
    filename: SHEET,
    projectRoot: path.dirname(import.meta.dirname),
  }).stylesheet();
};

const sheet = await compiled();

const declarationsOf = (className: string) =>
  (sheet.s ?? [])
    .filter(([name]) => name === className)
    .flatMap(([, rules]) => rules.flatMap((rule) => rule.d ?? []));

const isDark = (conditions: readonly MediaCondition[] | undefined) =>
  JSON.stringify(conditions) === JSON.stringify([["=", "prefers-color-scheme", "dark"]]);

interface Schemes {
  readonly dark: readonly string[];
  readonly light: readonly string[];
}

const schemesOf = (name: string) => {
  const values = (sheet.vr ?? []).find(([variable]) => variable === name)?.[1] ?? [];

  return {
    dark: values.filter((value) => isDark(value[1])).map((value) => hex(value[0])),
    light: values.filter((value) => value[1] === undefined).map((value) => hex(value[0])),
  } satisfies Schemes;
};

describe("the phone's stylesheet", () => {
  it("holds each color a prop reads at palette.ts's value in light and in dark", () => {
    assert.deepStrictEqual(
      VALUES.map((token) => ({ token, ...schemesOf(cssName(token)) })),
      VALUES.map((token) => ({
        dark: [paletteFor(true)[token]],
        light: [paletteFor(false)[token]],
        token,
      })),
      "src/styles.css and src/lib/palette.ts spell these colors twice: change one in both",
    );
  });

  it("declares every token once in light and once in dark, and no dark variable beside them", () => {
    assert.deepStrictEqual(
      TOKENS.map(schemesOf).map(({ dark, light }) => [dark.length, light.length]),
      TOKENS.map(() => [1, 1]),
    );

    const darkOnly = (sheet.vr ?? [])
      .filter(([, values]) => values.some((value) => isDark(value[1])))
      .map(([name]) => name);

    assert.deepStrictEqual(darkOnly.toSorted(), TOKENS.toSorted());
  });

  it("draws each token's class from the token's own variable", () => {
    assert.deepStrictEqual(
      TOKENS.map((token) => JSON.stringify(declarationsOf(`bg-${token}`))),
      TOKENS.map((token) => JSON.stringify([[[{}, "var", token, 1], "backgroundColor", 1]])),
    );
  });

  it("reads a rem at the root's 16px, so the spacing step and the radii are the web's", () => {
    assert.deepStrictEqual(
      [declarationsOf("p-4"), declarationsOf("rounded-lg")],
      [[{ padding: 16 }], [{ borderRadius: 8 }]],
      "react-native-css reads a rem at src/styles.css's `:root` font size, else at 14",
    );
  });

  it("sets a size alone, with no line height beside it", () => {
    assert.deepStrictEqual(
      SIZES.map((size) => declarationsOf(`text-${String(size)}`)),
      SIZES.map((size) => [{ fontSize: size }]),
      "a size class sets the font size alone, as a StyleSheet `fontSize` did",
    );
  });

  it("draws a line height from its class", () => {
    assert.deepStrictEqual(declarationsOf("leading-[22px]"), [{ lineHeight: 22 }]);
  });

  it("draws a placeholder's colour from the token's own variable", () => {
    assert.strictEqual(
      JSON.stringify(declarationsOf("placeholder:text-muted-foreground")),
      JSON.stringify([[[{}, "var", "muted-foreground", 1], ["placeholderTextColor"], 1]]),
    );
  });

  it("pads no multi-line field with py-*, which iOS's own top padding then overrides", () => {
    const sources = readdirSync(import.meta.dirname, { recursive: true, encoding: "utf-8" })
      .filter((file) => file.endsWith(".tsx"))
      .map((file) => ({ file, text: readFileSync(path.join(import.meta.dirname, file), "utf-8") }));

    const padded = sources.flatMap(({ file, text }) =>
      text
        .split("<TextInput")
        .slice(1)
        .map((rest) => rest.slice(0, rest.indexOf("/>")))
        .filter((field) => /\bmultiline\b/u.test(field) && /\bpy-/u.test(field))
        .map(() => file),
    );

    assert.deepStrictEqual(
      padded,
      [],
      "py-* compiles to paddingBlock, and a multiline TextInput with no paddingTop takes iOS's 5: write pt-* and pb-*",
    );
  });
});
