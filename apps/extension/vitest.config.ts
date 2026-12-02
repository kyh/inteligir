import babel from "@rolldown/plugin-babel";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { WxtVitest } from "wxt/testing/vitest-plugin";

export default defineConfig({
  plugins: [
    WxtVitest({ root: import.meta.dirname }),
    viteReact(),
    babel({
      exclude: [
        /[/\\]node_modules[/\\]|^\0rolldown\/runtime\.js$/u,
        /\.test\.tsx?$/u,
        /\/test-support\//u,
      ],
      presets: [reactCompilerPreset()],
    }),
  ],
  test: {
    environment: "jsdom",
    execArgv: ["--no-experimental-webstorage"],
    include: ["src/capture/**/*.test.ts", "src/entrypoints/**/*.test.tsx"],
    maxWorkers: 2,
    testTimeout: 20_000,
  },
});
