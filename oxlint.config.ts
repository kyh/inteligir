import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import landmines from "ultracite/oxlint/landmines";
import next from "ultracite/oxlint/next";
import react from "ultracite/oxlint/react";

const noDatabase = {
  group: ["@repo/db", "@repo/db/**"],
  message: "Only @repo/service talks to Postgres. Go through an oRPC procedure.",
};

const noService = {
  group: ["@repo/service", "@repo/service/**"],
  message: "@repo/service is server code. Type against @repo/contract.",
};

const noNode = {
  group: ["node:*"],
  message: "@repo/contract ships inside every client. Node built-ins belong in @repo/service.",
};

const fluidRegistryFiles = [
  "packages/ui/src/components/ui/**",
  "packages/ui/src/components/fluid-hover-highlight.tsx",
  "packages/ui/src/hooks/**",
  "packages/ui/src/lib/**",
];

export default defineConfig({
  extends: [core, react, antiSlop, landmines],
  jsPlugins: [...landmines.jsPlugins, "./scripts/lint/repo-plugin.ts"],
  options: { denyWarnings: true, reportUnusedDisableDirectives: "error", typeAware: true },
  ignorePatterns: [...core.ignorePatterns, ...fluidRegistryFiles, ".claude", ".codex", "**/.data"],
  overrides: [
    {
      files: ["**/env.ts"],
      rules: { "node/no-process-env": "off" },
    },
    { files: ["apps/web/**"], plugins: next.plugins, rules: next.rules },
    {
      files: ["apps/web/src/**"],
      rules: { "no-restricted-imports": ["error", { patterns: [noDatabase] }] },
    },
    {
      files: ["packages/vault-engine/**/*.test.ts"],
      rules: { "landmines/no-cold-start-in-test": "off" },
    },
    {
      files: ["apps/extension/**", "packages/ui/**"],
      rules: { "no-restricted-imports": ["error", { patterns: [noDatabase, noService] }] },
    },
    {
      files: ["packages/db/src/**"],
      rules: { "repo/rls-tables": "error" },
    },
    {
      files: ["packages/contract/**"],
      rules: { "no-restricted-imports": ["error", { patterns: [noDatabase, noService] }] },
    },
    {
      files: ["packages/contract/src/**"],
      excludeFiles: ["**/*.test.ts"],
      rules: { "no-restricted-imports": ["error", { patterns: [noDatabase, noService, noNode] }] },
    },
  ],
  rules: {
    "anti-slop/require-safety-comment-for-type-assertion": "off",
    "import/extensions": ["error", "always", { checkTypeImports: true, ignorePackages: true }],
    "repo/no-auth-fetch-options": "error",
    "repo/no-server-actions": "error",
    "node/no-process-env": "error",
    "typescript/consistent-type-assertions": ["error", { assertionStyle: "never" }],
    "typescript/no-floating-promises": [
      "error",
      {
        allowForKnownSafeCalls: [
          { from: "package", package: "node:test", name: ["describe", "it", "suite", "test"] },
        ],
      },
    ],
    "typescript/switch-exhaustiveness-check": [
      "error",
      { considerDefaultExhaustiveForUnions: true },
    ],
  },
});
