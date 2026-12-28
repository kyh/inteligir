import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import landmines from "ultracite/oxlint/landmines";
import next from "ultracite/oxlint/next";
import react from "ultracite/oxlint/react";

const tests = ["**/test-support/**", "**/*.test.ts"];

const NODE = "^node:";
const REACT = "^react(?:-dom)?(?:/|$)";

interface ImportPattern {
  readonly message: string;
  readonly regex: string;
}

const SUITES_ONLY = {
  message: "only a suite imports test-support/",
  regex: "(?:^|/)test-support/",
};

const DATABASE_ONLY = {
  message: "only @repo/service reaches Postgres: call a procedure or one of its exports",
  regex: "^@repo/db(?:/|$)",
};

const SERVER_ONLY = {
  message: "MCP lives in @repo/service alone",
  regex: "^(?:@orpc/mcp|@modelcontextprotocol/server)(?:/|$)",
};

const restrictedImports = (
  patterns: readonly ImportPattern[],
): ["error", { patterns: ImportPattern[] }] => [
  "error",
  { patterns: [SUITES_ONLY, DATABASE_ONLY, SERVER_ONLY, ...patterns] },
];

// WARNING: an override's options replace the base's, so each no-restricted-imports row restates them
const platform = (dir: string, regex: string, message: string) => ({
  excludeFiles: tests,
  files: [`${dir}/src/**`],
  rules: { "no-restricted-imports": restrictedImports([{ message, regex }]) },
});

export default defineConfig({
  extends: [core, react, antiSlop, landmines],
  jsPlugins: [...landmines.jsPlugins, "./scripts/lint-plugin.ts"],
  options: { denyWarnings: true, reportUnusedDisableDirectives: "error", typeAware: true },
  ignorePatterns: [...(core.ignorePatterns ?? []), ".claude"],
  overrides: [
    { files: ["**/env.ts"], rules: { "node/no-process-env": "off" } },
    { files: ["apps/web/**"], plugins: next.plugins, rules: next.rules },
    {
      files: ["**/*.mjs"],
      rules: {
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-call": "off",
        "typescript/no-unsafe-member-access": "off",
      },
    },
    {
      files: tests,
      rules: {
        "no-restricted-imports": "off",
        "no-empty-function": "off",
        "typescript/require-await": "off",
        "typescript/no-unsafe-argument": "off",
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-return": "off",
      },
    },
    // the deployment's own step, before the site is built
    { files: ["apps/web/scripts/**"], rules: { "no-restricted-imports": "off" } },
    platform(
      "packages/contract",
      `${NODE}|${REACT}`,
      "@repo/contract loads in the page, the site and the engine",
    ),
    platform("packages/ui", `${NODE}|^@orpc/|^@repo/contract`, "@repo/ui is the browser's alone"),
    {
      excludeFiles: tests,
      files: ["packages/service/src/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              SUITES_ONLY,
              {
                message: "@repo/service is the server's: no React, and Next hands it what it needs",
                regex: `${REACT}|^next(?:/|$)|^@repo/ui(?:/|$)`,
              },
            ],
          },
        ],
      },
    },
  ],
  rules: {
    "inteligir/no-auth-fetch-options": "error",
    "inteligir/no-server-actions": "error",
    "anti-slop/require-safety-comment-for-type-assertion": "off",
    "import/extensions": ["error", "always", { checkTypeImports: true, ignorePackages: true }],
    // Short why-comments are welcome where code is tricky.
    "landmines-style/no-comments": "off",
    // A function may state its return type where that reads better than the inferred one.
    "landmines-types/no-explicit-return-types": "off",
    "no-restricted-imports": restrictedImports([]),
    "no-await-in-loop": "off",
    "node/no-process-env": "error",
    "typescript/consistent-return": "off",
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
    "react/jsx-no-constructed-context-values": "off",
    "typescript/no-misused-spread": ["error", { allow: [{ from: "lib", name: "string" }] }],
    "require-await": "off",
    "typescript/require-await": "error",
    "typescript/consistent-type-assertions": ["error", { assertionStyle: "never" }],
    "unicorn/no-instanceof-builtins": ["error", { exclude: ["Function"] }],
  },
});
