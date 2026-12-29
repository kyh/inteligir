---
name: practices-tooling
description: This repo's tooling conventions, each with the upstream page it follows: pnpm, Turborepo, TypeScript, Node as the script runner, oxlint, GitHub Actions, agent instruction files. Use before changing package.json scripts, pnpm-workspace.yaml, turbo.json, a tsconfig, the lint config, a workflow or AGENTS.md.
---

# Tooling practices

Each entry is a convention, where it lives, and the upstream page it follows. Read the page before you build on an entry: the page wins. `AGENTS.md` → Rules that matter says how to add or change one.

## pnpm

- One default catalog holds every version two or more workspaces share; knip fails on an entry no manifest uses. `pnpm-workspace.yaml` · [Catalogs](https://pnpm.io/catalogs)
- Releases wait 24 hours. Setting the age explicitly makes it strict: pnpm fails rather than fall back to a too-new version. `pnpm-workspace.yaml` · [minimumReleaseAgeStrict](https://pnpm.io/settings/dependency-resolution#minimumreleaseagestrict)
- An exception is an exact version under `minimumReleaseAgeExclude`; pnpm prunes it once the lockfile moves past it. `pnpm-workspace.yaml` · [minimumReleaseAgeExcludePrune](https://pnpm.io/settings/dependency-resolution#minimumreleaseageexcludeprune)

## Turborepo

- Code generation is its own cached task, `generate`, that `typecheck` depends on (`next typegen`). `turbo.json`, per-app `turbo.json` · [Package configurations](https://turborepo.dev/docs/reference/package-configurations)
- The web build's cache key includes the root `.env` and `.env.database`, since the build loads them. `apps/web/turbo.json` · [Configuration](https://turborepo.dev/docs/reference/configuration)
- Server env keys are declared in `globalEnv`; `env.test.ts` holds the list equal to the env schema and `.env.example`. `turbo.json` · [Configuration](https://turborepo.dev/docs/reference/configuration)

## TypeScript

- Every workspace tsconfig states `types`: `["node"]` where the program runs on Node, `[]` where it must not assume it. [TSConfig: types](https://www.typescriptlang.org/tsconfig/types.html)
- `typecheck` runs `tsrs`, the Rust port of TypeScript, from the root manifest: pnpm puts the root's binaries on every script's path. `typescript` stays installed for the tools that load it, such as Next and the editor. [tsrs](https://github.com/oxc-project/tsrs), [pnpm run](https://pnpm.io/cli/run)
- The editor runs the native TypeScript language server from the workspace. `.vscode/settings.json` · [typescript-go](https://github.com/microsoft/typescript-go)
- An alias is `"#/*": "./src/*"` in the workspace's `package.json` `imports`, never tsconfig `paths`, and is imported with its extension (`#/lib/foo.ts`): Node, TypeScript, the bundlers and the shadcn CLI then resolve one map. Another workspace's code goes through that package's `exports`. [Node.js: subpath imports](https://nodejs.org/api/packages.html#subpath-imports), [TypeScript: package.json imports](https://www.typescriptlang.org/docs/handbook/modules/reference.html#packagejson-imports-and-self-name-imports), [TypeScript 6.0: `#/`](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/)

## Node as the TypeScript runner

- `engines.node` names one LTS major, in the root and in `apps/web` (Vercel's root directory, whose `package.json` wins there). Vercel and CI both take that major's latest release. [Vercel: Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
- pnpm fetches that Node and runs scripts on it, whatever the machine's default: `devEngines.runtime` names it, `runtimeOnFail: download` fetches it. `onFail` stays `"warn"` because npm reads the field too and would refuse to run. `package.json`, `pnpm-workspace.yaml` · [devEngines.runtime](https://pnpm.io/package_json#devenginesruntime)
- A pnpm script installs first when `node_modules` is missing or behind the lockfile. If that install fails, pnpm only warns, and runs the script on the old packages. `pnpm-workspace.yaml` · [verifyDepsBeforeRun](https://pnpm.io/settings/build#verifydepsbeforerun)
- Every TypeScript script and test runs on Node itself, by type stripping. Tools with their own CLI, such as `next` and `drizzle-kit`, still run theirs. [Node.js: TypeScript](https://nodejs.org/api/typescript.html)
- Workspaces Node runs extend `@kyh/tsconfig/node.json`, the tsconfig Node's guide recommends. Browser workspaces extend `@kyh/tsconfig/dom.json`; `apps/web`, whose tests and scripts Node runs, adds `erasableSyntaxOnly` and `verbatimModuleSyntax`. [Node.js: TypeScript](https://nodejs.org/api/typescript.html)
- A package with no `exports` map needs its file path where Node loads it: `next/server.js`. [Node.js: mandatory file extensions](https://nodejs.org/api/esm.html#mandatory-file-extensions)
- Scripts load env files through `dotenv-cli`, not `node --env-file`: the non-Node tools need it anyway, and the two order files oppositely. `with-env` scripts · [Node.js: --env-file](https://nodejs.org/api/cli.html#--env-filefile)

## oxlint

All in `oxlint.config.ts`.

- Type assertions are banned; `as const` and `satisfies` remain. The preset's safety-comment rule is off because every assertion it would comment on is already an error. [consistent-type-assertions](https://oxc.rs/docs/guide/usage/linter/rules/typescript/consistent-type-assertions.html)
- A `switch` over a union names every member or has a `default`. One that names every member ends `default: return x satisfies never`, so a new member fails to compile there. [switch-exhaustiveness-check](https://oxc.rs/docs/guide/usage/linter/rules/typescript/switch-exhaustiveness-check.html)
- `process.env` is read only in a file named `env.ts`, one per runtime. Each reader turns a blank value into `undefined`, so `??` fallbacks work. [node/no-process-env](https://oxc.rs/docs/guide/usage/linter/rules/node/no-process-env.html)
- Rules only this repo needs are a JS plugin, `repo/*`: one better-auth call style, one mutation path, row-level security on every app table. `scripts/lint/repo-plugin.ts` · [JS plugins](https://oxc.rs/docs/guide/usage/linter/js-plugins.html)
- Strictness lives in the config's `options`, not in flags, so the CLI, `lint:fix` and the editor agree. [Config file reference](https://oxc.rs/docs/guide/usage/linter/config-file-reference.html)
- Type-aware rules run on tsrs, which oxlint uses whenever it is installed. `typeCheck` stays off in the config: it covers only the files oxlint lints and needs the generated route types. [Type-aware linting](https://oxc.rs/docs/guide/usage/linter/type-aware.html)
- Interface rules are outtrue's `strict` preset, on `apps/` and `packages/`. Off or loosened: `logical-properties`, which upstream says to turn on only for a project that ships a right-to-left language; `index-in-sync`, since there is no component index; `text-contrast` measures WCAG AA, not the default APCA; in `packages/ui`, the two rules against restyling a primitive, since primitives there build on each other. Fluid's own files are ignored, as for every rule. [outtrue: rules](https://github.com/jakubkrehel/outtrue#rules), [options](https://github.com/jakubkrehel/outtrue/blob/main/OPTIONS.md)
- Package walls are `no-restricted-imports` overrides per directory. [no-restricted-imports](https://oxc.rs/docs/guide/usage/linter/rules/eslint/no-restricted-imports.html)
- Relative and `#/` imports carry their extension, type imports included, in every workspace. [import/extensions](https://oxc.rs/docs/guide/usage/linter/rules/import/extensions.html)

## GitHub Actions

All in `.github/workflows/`.

- Checkout does not persist credentials. [actions/checkout](https://github.com/actions/checkout)
- A workflow's default token is read-only (`permissions: contents: read`); a job that needs more raises it for itself. [Secure use](https://docs.github.com/en/actions/reference/security/secure-use), [Workflow syntax: permissions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions)
- Actions are referenced by full semver tag and locked to their commits, transitive ones included. After changing a `uses:`, run `gh actions-lock` (extension `github/gh-actions-lock`) and commit the lockfile; CI's `lockfile` job fails when it is out of step. Bumps are by hand: there is no Dependabot. `actions.lock` · [Workflow dependency lockfiles](https://docs.github.com/en/actions/concepts/security/workflow-dependency-lockfiles), [Lock workflow dependencies](https://docs.github.com/en/actions/how-tos/secure-your-work/lock-workflow-dependencies), [gh-actions-lock](https://github.com/github/gh-actions-lock)
- `pnpm/setup` gets no `runtime` input: it installs the Node `devEngines.runtime` names. A job that needs no workspace packages sets `install: false`. `ci.yml` · [pnpm/setup](https://github.com/pnpm/setup)
- Turborepo's cache lasts between runs through `actions/cache`, one entry per job and commit. Its key includes the Node version, which Turborepo doesn't hash, and `TURBO_CACHE_MAX_SIZE` keeps an entry from growing without end. Tests are never cached. `ci.yml` · [Turborepo: GitHub Actions](https://turborepo.dev/docs/guides/ci-vendors/github-actions), [cacheMaxSize](https://turborepo.dev/docs/reference/configuration)

- CI publishes the plugin: when `main` has a version in `manifest.json` with no tag, a job that waits for every check builds it and makes the release. The tag is the bare version, and `main.js` and `manifest.json` are attached, as Obsidian and BRAT read them. BRAT takes the highest version among all the repo's releases. `ci.yml` · [Obsidian: submit your plugin](https://docs.obsidian.md/Plugins/Releasing/Submit+your+plugin), [BRAT for developers](https://github.com/TfTHacker/obsidian42-brat/blob/main/BRAT-DEVELOPER-GUIDE.md)

## Obsidian plugin

- Vite builds one CommonJS file that leaves `obsidian` out, with the plugin at `exports.default`. `apps/obsidian/vite.config.ts` · [Obsidian: sample plugin](https://github.com/obsidianmd/obsidian-sample-plugin), [Vite: library mode](https://vite.dev/guide/build#library-mode)

## Agent instructions

- `AGENTS.md` is the only instruction file. A `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` in the working directory or above, a personal one included, makes Claude Code ignore it. [Claude Code: memory](https://code.claude.com/docs/en/memory)
- A workspace with rules of its own carries a nested `AGENTS.md`, loaded when an agent works there. [Claude Code: memory](https://code.claude.com/docs/en/memory)
