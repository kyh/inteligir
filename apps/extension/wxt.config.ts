import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "wxt";
import { z } from "zod";

import product from "../../package.json" with { type: "json" };
import { isProduction } from "./env.ts";
import { extensionManifest } from "./src/manifest.ts";

const { version } = product;

const NAMED_FILES = ["background.js", "capture.js", "manifest.json", "options.html"];

const STORE_MODE = "store";

const fail = (message: string): never => {
  throw new Error(`@repo/extension: ${message}`);
};

const shippedFiles = (dir: string) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
    .toSorted();

const vendoredLicences = () =>
  z
    .array(z.object({ path: z.string() }))
    .parse(
      JSON.parse(
        execFileSync(
          "pnpm",
          ["ls", "--json", "--depth", "-1", "--filter-prod", "@repo/extension..."],
          { encoding: "utf-8" },
        ),
      ),
    )
    .flatMap(({ path: dir }) => {
      const texts = path.join(dir, "licenses");

      return existsSync(texts)
        ? readdirSync(texts).map((name) => ({
            absoluteSrc: path.join(texts, name),
            relativeDest: `licenses/${name}`,
          }))
        : [];
    });

const checkStoreZip = (outDir: string, zipPath: string) => {
  const files = shippedFiles(outDir);

  for (const file of NAMED_FILES.filter((named) => !files.includes(named))) {
    fail(`the store build has no ${file}`);
  }

  const listed = spawnSync("/usr/bin/unzip", ["-Z1", zipPath], { encoding: "utf-8" });

  const zipped = listed.stdout
    .split("\n")
    .filter((line) => line !== "" && !line.endsWith("/"))
    .toSorted();

  if (listed.status !== 0 || !isDeepStrictEqual(zipped, files)) {
    fail(`${zipPath} does not hold exactly the files of ${outDir}`);
  }
};

export default defineConfig({
  hooks: {
    "build:before": (wxt) => {
      if (wxt.config.mode === STORE_MODE && !isProduction()) {
        fail("a store build ships React's production build: run it with NODE_ENV=production");
      }
    },
    "vite:build:extendConfig": (entrypoints, viteConfig) => {
      const group = entrypoints.map((entrypoint) => entrypoint.name).join("-");
      viteConfig.build = { ...viteConfig.build, license: { fileName: `licenses/${group}.md` } };
    },
    "build:publicAssets": (_wxt, files) => {
      files.push(...vendoredLicences());
    },
    "build:manifestGenerated": (wxt, generated) => {
      if (wxt.config.command !== "build") {
        return;
      }

      const intended = extensionManifest(version, { store: wxt.config.mode === STORE_MODE });

      // As the file holds it, without the keys WXT leaves undefined.
      const written: unknown = JSON.parse(JSON.stringify(generated));

      if (!isDeepStrictEqual(written, intended)) {
        fail(`the build's manifest is not src/manifest.ts's: ${JSON.stringify(written)}`);
      }
    },
    "zip:extension:done": (wxt, zipPath) => {
      try {
        if (wxt.config.mode !== STORE_MODE) {
          fail("a zip is the Web Store's: `wxt zip --mode store` (pnpm package:extension)");
        }

        checkStoreZip(wxt.config.outDir, zipPath);
      } catch (error) {
        rmSync(zipPath, { force: true });
        throw error;
      }
    },
  },
  imports: false,
  manifest: ({ mode }) => {
    const { manifest_version: _written, ...manifest } = extensionManifest(version, {
      store: mode === STORE_MODE,
    });

    return manifest;
  },
  srcDir: "src",
  vite: () => ({
    plugins: [
      viteReact(),
      babel({
        presets: [
          reactCompilerPreset({
            environment: { validateNoDynamicallyCreatedComponentsOrHooks: true },
          }),
        ],
      }),
      tailwindcss(),
    ],
  }),
  zip: { artifactTemplate: "inteligir-extension-{{version}}.zip" },
});
