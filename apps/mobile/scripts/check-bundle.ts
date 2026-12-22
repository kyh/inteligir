import { globSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

const read = (pattern: string) =>
  globSync(pattern, { cwd: root }).map((file) => readFileSync(path.join(root, file), "utf-8"));

const tokens = [
  ...read("src/styles.css")
    .join("")
    .matchAll(/^\s*--color-(?<name>[\w-]+):/gmu),
].map(({ groups }) => groups?.name ?? "");

const colorClass = new RegExp(
  String.raw`(?<![\w:-])(?:[a-z]+:)*(?:bg|border|text)-(?:${tokens.join("|")})(?:/\d+)?(?![\w/-])`,
  "gu",
);

const used = new Set(read("src/**/*.tsx").flatMap((source) => source.match(colorClass) ?? []));

if (used.size === 0) {
  throw new Error("Found no color classes in src: check how this script looks for them.");
}

// A theme's color is a variable, so the plain declaration is `var`; `/opacity` compiles to a second
// one, `colorMix`, and without it the class draws the color solid.
const declares = (bundle: string, name: string) => {
  const start = bundle.indexOf(`["${name}",[{s:`);
  const rules = start === -1 ? "" : bundle.slice(start, bundle.indexOf("}]]", start));
  const color = name.includes("/") ? /"colorMix"|Color:"#/u : /\{\},"var"|[cC]olor:"#/u;

  return color.test(rules);
};

const bundle = read("dist/_expo/static/js/ios/*.js").join("");
const missing = [...used].filter((name) => !declares(bundle, name));

if (missing.length > 0) {
  throw new Error(
    `The iOS bundle has no color for: ${missing.join(", ")}. See Gotchas in apps/mobile/AGENTS.md.`,
  );
}

console.log(`The iOS bundle styles all ${used.size} color classes.`);
