import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { callsIn } from "@repo/contract/test-support/surface-parity.test-utils";

const CLIENT = path.resolve(import.meta.dirname, "..");

const QUERIES = path.join(CLIENT, "workspace-queries.ts");

// the contract's one caller: it uploads for the apps
const UPLOADS = fileURLToPath(import.meta.resolve("@repo/contract/rpc/call-outcome"));

const IMPORTED = /^import (?!type\b)[^;]*?\bfrom "(?<module>[^"]+)"/gmu;

const isShipped = (file: string) => /(?<!\.test|\.test-utils|\.d)\.tsx?$/u.test(file);

const sourcesUnder = async (root: string) => {
  const entries = await readdir(root, { recursive: true });
  const files = entries.filter((file) => isShipped(file)).map((file) => path.join(root, file));

  return new Map(
    await Promise.all(
      files.map(async (file): Promise<[string, string]> => [file, await readFile(file, "utf-8")]),
    ),
  );
};

const importsOf = (file: string, source: string) =>
  [...source.matchAll(IMPORTED)].flatMap(({ groups }) => {
    const module = groups?.module ?? "";

    if (module.startsWith("@repo/client/")) {
      return [path.join(CLIENT, `${module.slice("@repo/client/".length)}.ts`)];
    }

    if (module === "@repo/contract/rpc/call-outcome") {
      return [UPLOADS];
    }

    return module.startsWith(".") ? [path.resolve(path.dirname(file), module)] : [];
  });

/** `workspaceQueries` holds every app's reads: only the ones the app names are its own. */
const readsNamedIn = (sources: readonly string[], queries: string) =>
  queries.split(/\n(?= {2}\w+: )/u).flatMap((written) => {
    const name = /^ {2}(?<name>\w+): /u.exec(written)?.groups?.name ?? "";

    const called = new RegExp(
      String.raw`\b(?:queries|reads|useWorkspaceQueries\(\))\s*\.\s*${name}\(`,
      "u",
    );

    return name !== "" && sources.some((source) => called.test(source)) ? callsIn(written) : [];
  });

/**
 * What an app calls: in its own source, in the modules of @repo/client it imports, and through the
 * shared reads it names.
 */
export const appCalls = async (root: string) => {
  const [own, shared, uploads] = await Promise.all([
    sourcesUnder(root),
    sourcesUnder(CLIENT),
    readFile(UPLOADS, "utf-8"),
  ]);

  const all = new Map([...shared, ...own, [UPLOADS, uploads]]);
  const reached = new Set<string>();
  const waiting = [...own.keys()];

  for (let file = waiting.pop(); file !== undefined; file = waiting.pop()) {
    const source = all.get(file);

    if (source !== undefined && !reached.has(file)) {
      reached.add(file);

      // the contract's own imports are what it calls with, not what an app does
      waiting.push(...(file === UPLOADS ? [] : importsOf(file, source)));
    }
  }

  const sources = [...reached].flatMap((file) => (file === QUERIES ? [] : (all.get(file) ?? [])));

  return [...sources.flatMap(callsIn), ...readsNamedIn(sources, all.get(QUERIES) ?? "")];
};

const FOR_A_MODEL = "written for a model to read; a screen draws the same from";

/** What neither app calls, each with its reason, so the two are held to one list. */
export const APP_GAPS = {
  "workspace.files.createNote":
    "a model writes a whole note at once; an editor makes and syncs one",
  "workspace.files.edit": "how a model changes a note's text; a person types in the editor",
  "workspace.files.list": `${FOR_A_MODEL} listing.page`,
  "workspace.files.read": `${FOR_A_MODEL} files.get`,
  "workspace.files.save": "the extension's: it files a page and its screenshot in one call",
  "workspace.files.saveLinks": "a model sends many at once; an app saves each with files.saveLink",
  "workspace.files.version":
    "Versions restores a version rather than showing it, and keeps the text it replaced",
  "workspace.guide": "tells an assistant how to write notes; a person has the editor's menus",
  "workspace.organize.outline": `${FOR_A_MODEL} listing.titles`,
  "workspace.organize.suggest": "the extension's: it suggests where to file the page in its tab",
  "workspace.search": `${FOR_A_MODEL} listing.page, which takes the words too`,
  "workspace.views.read": `${FOR_A_MODEL} views.rows`,
};
