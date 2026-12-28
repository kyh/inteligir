import { defineConfig } from "vite";
import type { Plugin } from "vite";

/** Wraps the bundle as a module that exports its own text, which any bundler can carry. */
const asText: Plugin = {
  generateBundle(_options, bundle) {
    for (const file of Object.values(bundle)) {
      if (file.type === "chunk") {
        file.code = `export default ${JSON.stringify(file.code)};\n`;
      }
    }
  },
  name: "engine-as-text",
};

/** One file, so the service can put it on a machine that holds nothing but Node. */
export default defineConfig({
  build: {
    outDir: "dist",
    rolldownOptions: { output: { codeSplitting: false, entryFileNames: "bundle.js" } },
    ssr: "src/main.ts",
    target: "node24",
  },
  plugins: [asText],
  ssr: { noExternal: true },
});
