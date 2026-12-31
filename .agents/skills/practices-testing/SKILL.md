---
name: practices-testing
description: This repo's testing conventions, each with the upstream page it follows: the runner, database suites, test helpers. Use before writing or changing tests, database suites or test helpers.
---

# Testing practices

Each entry is a convention, where it lives, and the upstream page it follows. Read the page before you build on an entry: the page wins. `AGENTS.md` → Rules that matter says how to add or change one.

- Tests run on plain `node --test` with `node:assert/strict`: no tsx, loader, vitest, jest or runner config. [Node.js test runner](https://nodejs.org/api/test.html)
- Tests cover substantial logic only, never components or the DOM: rendering is left to Base UI and the browser. Node runs no JSX, so a test imports only `.ts` modules, and logic worth testing moves out of the component into a `.ts` beside it. `apps/web/src/orpc/browser.ts` · [Node.js: TypeScript](https://nodejs.org/api/typescript.html)
- A test sits beside its subject as `*.test.ts`; shared helpers are `src/test-support/<name>.test-utils.ts` and static test data `<name>.fixture.ts`. [Node.js test runner](https://nodejs.org/api/test.html)

## Database suites

Drizzle publishes no testing guide, so what its pages don't cover rests on the Node pages linked here. The helpers are in `packages/service/src/test-support/`.

- A test that touches the database runs against a real libSQL file made by `drizzle-kit push`, the path production takes: no in-memory database, no driver fake. It inserts its rows through Drizzle and asserts on what a procedure returns, throws and stores, never on SQL text. [drizzle-kit push](https://orm.drizzle.team/docs/drizzle-kit-push)
- A database suite starts with nobody signed up: `startFromEmptyDatabase` deletes the last suite's vaults and runs `drizzle-seed`'s `reset` on the site's tables once, before it. It opens its own connection from `TEST_TURSO_DATABASE_URL`, so it can empty no other database, and throws if the app's own connection (`TURSO_DATABASE_URL`, set by the `test` script) differs. `db-suite.test-utils.ts` · [drizzle-seed](https://orm.drizzle.team/docs/seed-overview)
- The service suite runs one file at a time, because its files share the test databases and a reset empties them. `packages/service` `test` · [`--test-concurrency`](https://nodejs.org/api/cli.html#--test-concurrency)
- The site's test database is `packages/db/test.db`, and people's are files beside it. Turbo has `push:test` make it and the template afresh before the suite runs, here and in CI, so no database suite is ever skipped. `turbo.json` · [Turborepo: configuring tasks](https://turborepo.dev/docs/crafting-your-repository/configuring-tasks)

## The vault

- The sync is tested whole: devices with a disk in memory call the real router over the real database, so what is proved is that they agree. One test plays hundreds of random turns by two devices and an agent. `packages/service/src/vault/device-sync.test.ts`, `packages/vault-sync/src/test-support/memory-device.test-utils.ts` · [Node.js test runner](https://nodejs.org/api/test.html)
- A guard against losing notes gets a test that would lose them without it: an emptied folder, a burst of deletions, an edit made while a file is written. `packages/service/src/vault/device-sync.test.ts` · [Obsidian: Vault](https://docs.obsidian.md/Plugins/Vault), whose `process` writes only over what was read
- The plugin's built file runs in Chromium for `pnpm e2e sync`, with the browser's own IndexedDB and a stand-in for Obsidian's interface. The stand-in imports nothing, so Node's type stripping alone makes it a script. `scripts/e2e/obsidian-device.ts` · [stripTypeScriptTypes](https://nodejs.org/api/module.html#modulestriptypescripttypescode-options)
