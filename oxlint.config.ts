import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import landmines from "ultracite/oxlint/landmines";
import next from "ultracite/oxlint/next";
import react from "ultracite/oxlint/react";

const tests = ["**/test-support/**", "**/*.test.ts"];

const NODE = "^node:";
const NODE_OR_REACT = "^(?:node:|react(?:-dom)?(?:/|$))";

const CLIENT_IMPORTS =
  "^(?:node:|react(?:-dom|-native)?(?:/|$)|expo(?:-[^/]+)?(?:/|$)|@expo/|@repo/(?:editor|ui)(?:/|$))";

type ImportPattern =
  | { readonly message: string; readonly regex: string; readonly allowTypeImports?: boolean }
  | { readonly message: string; readonly group: string[] };

const SERVER_ONLY = {
  message: "MCP and OpenAPI meta live in @repo/service and apps/vault's connector alone",
  regex: "^(?:@orpc/(?:openapi|mcp)|@modelcontextprotocol/server)(?:/|$)",
};

const PAGE_ONLY =
  "^(?:react(?:-dom)?(?:/|$)|@repo/ui(?:/|$)|lucide-react|katex|pele(?:/|$))|/react(?:/|$)|\\.css$";

const SERVICE_PLATFORM = {
  message: "@repo/service runs on the server: no DOM, no React half and no stylesheet",
  regex: PAGE_ONLY,
};

const SERVICE_WITHOUT_NEXT = {
  message:
    "seed and sign-in-code run @repo/service on plain node: apps/web passes it Next's after()",
  regex: "^next(?:/|$)",
};

const NO_ORPC_IN_PAGE = {
  message: "the editor, @repo/ui and the phone's note page reach no oRPC module",
  regex: "^(?:@orpc/|@repo/contract/rpc/)",
};

const RPC_FOLDER = "packages/contract/src/rpc/**";

const ORPC_IN_RPC_FOLDER = {
  message: "only packages/contract/src/rpc/ reaches oRPC: a page loads the rest of the contract",
  regex: "^@orpc/|(?:^|/)rpc/",
};

const DATABASE_ONLY = {
  message: "only @repo/service reaches Postgres: call a procedure or one of its exports",
  regex: "^@repo/db(?:/|$)",
};

const SUITES_ONLY = {
  message: "only a suite imports test-support/: its fakes reach oRPC and node",
  regex: "(?:^|/)test-support/",
};

const CONTRACT_PLATFORM = {
  message: "@repo/contract loads on every client and the server",
  regex: NODE_OR_REACT,
};

const EDITOR_PLATFORM = {
  message: "@repo/editor runs in pages and headless on the server",
  regex: NODE,
};

const HEADLESS_FOLDER = "packages/editor/src/headless/**";

const HEADLESS_PLATFORM = {
  message: "packages/editor/src/headless/ runs on the server: no React half, stylesheet or node",
  regex: `^node:|${PAGE_ONLY}`,
};

const HEADLESS_WALL = {
  message: "a headless file reaches another folder by @repo/editor/headless/, never by a climb",
  regex: "(?:^|/)\\.\\./",
};

const HEADLESS_ALONE = {
  group: ["@repo/editor/**", "!@repo/editor/headless/**"],
  message:
    "the server, the page reader and the import and export workers load @repo/editor/headless/ alone",
};

const NOTE_PAGE_PLATFORM = {
  allowTypeImports: true,
  message: "the phone's note page has only the browser: no React Native, Expo module or node",
  regex: "^(?:node:|react-native(?:-[^/]+)?(?:/|$)|@react-native/|expo(?:-[^/]+)?(?:/|$)|@expo/)",
};

const NOTE_PAGE_WALL = {
  message: "the phone's note page imports nothing of the app outside page/ (page-host.ts)",
  regex: "^(?:\\.\\./|#/)",
};

const DESKTOP_BRIDGE = "apps/web/src/workspace/shell/desktop-bridge.ts";

const SHELL_API = {
  message:
    "only the workspace's shell/desktop-bridge.ts reaches the Mac app, through its preload's window.desktopBridge",
  regex: "^electron(?:/|$)",
};

const WORKSPACE_IMPORTS = [
  { message: "the workspace runs in a browser, where no node module loads", regex: NODE },
];

const IMPORT_RUN = "apps/web/src/workspace/import/import-run.ts";
const EXPORT_RUN = "apps/web/src/workspace/export/export-run.ts";

const WORKER_PLATFORM = {
  message: "an import and an export run in a module worker: no React half, @repo/ui or stylesheet",
  regex: PAGE_ONLY,
};

const NEW_ID = "apps/web/src/workspace/cloud/new-id.ts";

const IMPORT_WORKER_WALL = {
  group: ["../**", "!../cloud/new-id.ts", "./import-run.ts"],
  message:
    "the import worker leaves import/ only for cloud/new-id.ts, and never loads import-run.ts",
};

const EXPORT_WORKER_WALL = {
  group: ["../**", "./export-run.ts"],
  message: "the export worker reaches nothing of the app outside export/, and never export-run.ts",
};

const NEW_ID_LEAF = {
  message: "cloud/new-id.ts, which the import worker loads, imports none of the app's modules",
  regex: "^\\.",
};

// WARNING: an override's options replace the base's, so each no-restricted-imports row restates the repo-wide rows
const PHONE_ROOT = "apps/mobile/src/app/_layout.tsx";

const PHONE_NO_DOM = {
  message: "only the phone's web pages (src/editor/page/: the note and the view) draw DOM",
  regex: "^(?:@repo/(?:editor|ui)(?:/|$)|react-dom(?:/|$))",
};

const PHONE_RUNTIME_BUILT = {
  message: "only the root layout builds the phone's runtime; read it with useRuntime()",
  regex: "(?:^#/runtime|/runtime)/app-runtime(?:\\.ts)?$",
};

const restrictedImports = (
  patterns: readonly ImportPattern[],
): ["error", { patterns: ImportPattern[] }] => [
  "error",
  { patterns: [SERVER_ONLY, SUITES_ONLY, DATABASE_ONLY, ...patterns] },
];

const BROWSER_STAND_INS = [
  "apps/extension/src/background/worker.test.ts",
  "apps/web/src/workspace/desktop-updates.test.ts",
  "apps/web/src/workspace/shell/desktop-bridge.test.ts",
  "apps/web/src/workspace/test-support/desktop-shell.test-utils.ts",
  "packages/editor/src/file/note-save.test.ts",
  "packages/service/src/blobs/blob-release.test.ts",
  "packages/service/src/rpc/v1-rpc.test.ts",
];

const HARNESS_DRIVEN_SUITES = ["apps/mobile/src/styles.test.ts"];

const SLOW_SUITES = {
  "packages/editor/src/headless/body/file-edit.test.ts": 1,
  "packages/editor/src/headless/codec/file-markdown.test.ts": 3,
  "packages/editor/src/headless/codec/link-resolve-oracle.test.ts": 1,
  "packages/service/src/blobs/blob-store.contract.test.ts": 1,
  "packages/service/src/workspace/workspace-imports.test.ts": 1,
  "packages/service/src/workspace/workspace-parity.test.ts": 1,
  "packages/service/src/workspace/workspace-sweeps.test.ts": 2,
};

const WAITED_OUT = {
  "packages/service/src/agent/relay.test.ts": 2,
};

const platformPurity = (dir: string, regex: string, message: string, ...more: ImportPattern[]) => ({
  excludeFiles: tests,
  files: [`${dir}/src/**`],
  rules: { "no-restricted-imports": restrictedImports([{ message, regex }, ...more]) },
});

export default defineConfig({
  extends: [core, react, antiSlop, landmines],
  jsPlugins: [...landmines.jsPlugins, "./scripts/lint/inteligir-plugin.ts"],
  options: { denyWarnings: true, reportUnusedDisableDirectives: "error", typeAware: true },
  ignorePatterns: [...(core.ignorePatterns ?? []), ".agents", ".claude", ".codex", ".wxt"],
  overrides: [
    { files: ["**/env.ts"], rules: { "node/no-process-env": "off" } },
    { files: ["packages/db/src/**"], rules: { "inteligir/rls-tables": "error" } },
    { files: ["apps/web/**"], plugins: next.plugins, rules: next.rules },
    {
      files: ["apps/web/src/workspace/**"],
      plugins: next.plugins,
      rules: { "nextjs/no-img-element": "off" },
    },
    {
      files: ["**/*.js", "**/*.mjs", "**/*.cjs"],
      rules: {
        "typescript/no-unsafe-argument": "off",
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-call": "off",
        "typescript/no-unsafe-member-access": "off",
        "typescript/no-unsafe-return": "off",
        "typescript/prefer-nullish-coalescing": "off",
        "typescript/strict-boolean-expressions": "off",
      },
    },
    {
      files: ["apps/web/agent/tools/web_fetch.ts", "apps/web/agent/tools/web_search.ts"],
      rules: { "unicorn/filename-case": "off" },
    },
    {
      files: BROWSER_STAND_INS,
      rules: { "landmines-testing/no-test-doubles": "off" },
    },
    {
      files: HARNESS_DRIVEN_SUITES,
      rules: { "landmines-structure/colocated-tests": "off" },
    },
    {
      files: ["packages/editor/**"],
      rules: {
        "react/forbid-dom-props": [
          "error",
          {
            forbid: [
              {
                disallowedFor: ["button"],
                message: "wrap an icon-only button in @repo/ui's <Tooltip> with an aria-label",
                propName: "title",
              },
            ],
          },
        ],
      },
    },
    {
      files: ["packages/editor/src/block-draggable.tsx"],
      rules: { "react/forbid-dom-props": "off" },
    },
    {
      files: tests,
      rules: {
        "no-restricted-imports": ["error", { patterns: [SERVER_ONLY] }],
        "no-empty-function": "off",
        "typescript/require-await": "off",
        "typescript/no-unsafe-argument": "off",
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-return": "off",
      },
    },
    {
      excludeFiles: [...tests, RPC_FOLDER],
      files: ["packages/contract/src/**"],
      rules: {
        "no-restricted-imports": restrictedImports([CONTRACT_PLATFORM, ORPC_IN_RPC_FOLDER]),
      },
    },
    {
      excludeFiles: tests,
      files: [RPC_FOLDER],
      rules: { "no-restricted-imports": restrictedImports([CONTRACT_PLATFORM]) },
    },
    {
      excludeFiles: [...tests, HEADLESS_FOLDER],
      files: ["packages/editor/src/**"],
      rules: { "no-restricted-imports": restrictedImports([EDITOR_PLATFORM, NO_ORPC_IN_PAGE]) },
    },
    {
      excludeFiles: tests,
      files: [HEADLESS_FOLDER],
      rules: {
        "no-restricted-imports": restrictedImports([
          HEADLESS_PLATFORM,
          HEADLESS_WALL,
          HEADLESS_ALONE,
          NO_ORPC_IN_PAGE,
        ]),
      },
    },
    platformPurity(
      "packages/page-reader",
      NODE_OR_REACT,
      "@repo/page-reader reads over its host's DOM",
      HEADLESS_ALONE,
    ),
    platformPurity("packages/client", CLIENT_IMPORTS, "@repo/client names no platform and no UI"),
    platformPurity("apps/extension", NODE, "@repo/extension runs in the browser"),
    platformPurity("packages/ui", NODE, "@repo/ui is browser-only", NO_ORPC_IN_PAGE),
    platformPurity(
      "packages/views",
      "^(?:node:|@tanstack/)",
      "@repo/views draws what its host hands it: no node, no queries",
      NO_ORPC_IN_PAGE,
    ),
    {
      excludeFiles: tests,
      files: ["apps/mobile/src/editor/page/**"],
      rules: {
        "no-restricted-imports": restrictedImports([
          NOTE_PAGE_PLATFORM,
          NOTE_PAGE_WALL,
          NO_ORPC_IN_PAGE,
        ]),
      },
    },
    {
      excludeFiles: [...tests, "apps/mobile/src/editor/page/**", PHONE_ROOT],
      files: ["apps/mobile/src/**"],
      rules: { "no-restricted-imports": restrictedImports([PHONE_NO_DOM, PHONE_RUNTIME_BUILT]) },
    },
    {
      files: [PHONE_ROOT],
      rules: { "no-restricted-imports": restrictedImports([PHONE_NO_DOM]) },
    },
    {
      excludeFiles: tests,
      files: ["apps/web/src/**"],
      rules: { "no-restricted-imports": restrictedImports([SHELL_API]) },
    },
    {
      excludeFiles: [...tests, DESKTOP_BRIDGE],
      files: ["apps/web/src/workspace/**"],
      rules: { "no-restricted-imports": restrictedImports([...WORKSPACE_IMPORTS, SHELL_API]) },
    },
    {
      files: [DESKTOP_BRIDGE],
      rules: { "no-restricted-imports": restrictedImports(WORKSPACE_IMPORTS) },
    },
    {
      excludeFiles: [...tests, IMPORT_RUN],
      files: ["apps/web/src/workspace/import/**"],
      rules: {
        "no-restricted-imports": restrictedImports([
          ...WORKSPACE_IMPORTS,
          SHELL_API,
          WORKER_PLATFORM,
          IMPORT_WORKER_WALL,
          HEADLESS_ALONE,
        ]),
      },
    },
    {
      excludeFiles: [...tests, EXPORT_RUN],
      files: ["apps/web/src/workspace/export/**"],
      rules: {
        "no-restricted-imports": restrictedImports([
          ...WORKSPACE_IMPORTS,
          SHELL_API,
          WORKER_PLATFORM,
          EXPORT_WORKER_WALL,
          HEADLESS_ALONE,
        ]),
      },
    },
    {
      files: [NEW_ID],
      rules: {
        "no-restricted-imports": restrictedImports([
          ...WORKSPACE_IMPORTS,
          SHELL_API,
          WORKER_PLATFORM,
          NEW_ID_LEAF,
          HEADLESS_ALONE,
        ]),
      },
    },
    {
      // served to the browser unbundled, so no schema library reads the server's answers there
      files: ["apps/vault/src/page/**"],
      rules: {
        "anti-slop/no-object-parameters": "off",
        "anti-slop/no-reflect-get": "off",
        "anti-slop/no-runtime-typeof": "off",
        "anti-slop/no-unknown-parameters": "off",
      },
    },
    {
      excludeFiles: tests,
      files: ["apps/vault/src/mcp/**"],
      rules: { "no-restricted-imports": ["error", { patterns: [SUITES_ONLY, DATABASE_ONLY] }] },
    },
    {
      excludeFiles: tests,
      files: ["packages/service/src/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          { patterns: [SUITES_ONLY, SERVICE_PLATFORM, SERVICE_WITHOUT_NEXT, HEADLESS_ALONE] },
        ],
      },
    },
    {
      excludeFiles: tests,
      files: [
        "packages/contract/src/**",
        "packages/editor/src/headless/formulas/displays.ts",
        "packages/editor/src/headless/formulas/expression.ts",
        "packages/editor/src/headless/formulas/format-result.ts",
        "packages/editor/src/headless/files/**",
        "packages/editor/src/headless/knowledge/**",
        "packages/editor/src/headless/markdown/**",
        "packages/editor/src/headless/text/**",
      ],
      rules: {
        "no-restricted-globals": [
          "error",
          {
            checkGlobalObject: true,
            globals: [
              { message: "take the random bytes or the id from the caller", name: "crypto" },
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
    // Short why-comments are welcome where code is tricky (docs/adr/0029).
    "landmines-style/no-comments": "off",
    // A function may state its return type where that reads better than the inferred one.
    "landmines-types/no-explicit-return-types": "off",
    "landmines-testing/no-fixed-sleep": ["error", { allow: WAITED_OUT }],
    "landmines-testing/no-flake-masking": ["error", { allow: SLOW_SUITES }],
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
