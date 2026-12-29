import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: { entry: "src/main.ts", fileName: () => "main.js", formats: ["cjs"] },
    // WARNING: `named` keeps the plugin at `exports.default`, where Obsidian looks for it.
    rolldownOptions: { external: ["obsidian"], output: { exports: "named" } },
    target: "es2022",
  },
  // WARNING: the manifest stays at the repository's root, where Obsidian's plugin directory reads it.
  plugins: [
    {
      async generateBundle() {
        this.emitFile({
          fileName: "manifest.json",
          source: await this.fs.readFile("../../manifest.json"),
          type: "asset",
        });
      },
      name: "obsidian-manifest",
    },
  ],
});
