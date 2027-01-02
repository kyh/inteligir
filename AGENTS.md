# AGENTS.md

**Inteligir**: a site and a plugin for Obsidian. Everyone who signs up to the site has an account, and a copy of their vault in a database of its own, which the plugin holds level with their devices, so Claude or any other agent in the cloud can work in it, its owner can read and edit it on the web, and what happens elsewhere comes in through plugins and starts workflows. It runs at inteligir.com, and anyone can run the same site on their own Vercel account. One typed stack (oRPC · better-auth · Drizzle · Turso) shipping to web (Next.js), an Obsidian plugin (Vite) and a browser extension (WXT). Setting one up: [README](README.md). This is the one instruction file for every coding agent; a workspace with rules of its own has a nested `AGENTS.md`. Don't add a `CLAUDE.md` or `CLAUDE.local.md`: Claude Code then reads that file instead of this one.

## How we work

A stricter rule elsewhere in this repo wins.

- **Test what you changed, once, as you go.** Run the full `pnpm verify` once, before you push, not
  before each commit. Re-run a passing check only when a later change could affect it. Don't
  benchmark or compare old and new unless asked.
- **Go deeper where a mistake is costly**: a schema change or migration, auth, payments, a release,
  or a bug that is hard to reproduce. Check those as much as they need.
- **Do what was asked.** List other problems you notice at the end, and leave them alone.
- **When a request is unclear, pick a sensible default, say which, and keep going.** Ask first only
  when a wrong guess would be hard to undo.
- **Visual work gets a fresh reviewer.** Before you call it done, have a subagent that hasn't seen
  the work critique screenshots of it. Fix what it finds, in two rounds at most.

## Quickstart (headless)

```sh
pnpm install && pnpm bootstrap --yes  # writes .env and makes the local databases
pnpm dev:web                          # http://localhost:3000 (/api/health answers {"status":"ok"})
```

`pnpm bootstrap --yes` is idempotent: re-run it any time.

- **Each checkout has its own local databases**, files in `packages/db`: `local.db` is the site's, `local.db-ada` is the vault of whoever has the username `ada`, and `local.db-template` is what a new person's is copied from. There is no server and no token. `pnpm db:reset` deletes them all and makes them again, for a branch whose schema differs.
- **A file isn't Turso**: it has no limits on time and size, and never goes through `fetch`. After changing how the site connects or what it sends at once, run it against [`sqld`](https://github.com/tursodatabase/libsql/releases), Turso's own server, with something in front of it that answers for `api.turso.tech` and the databases' hosts.
- **The test suites use files of their own**, `packages/db/test.db` and those beside it, which `pnpm test` makes afresh and each suite empties.

### Signing in

Any address signs up, with a code. Without `ACCOUNTS_EMAIL_FROM` and `RESEND_API_KEY` the site emails nobody and writes the code to its logs, which here is the terminal it runs in. `pnpm exec dotenv -e .env -- node scripts/sign-in-code.ts <email>` mints one without the site's output, so this gets a session cookie without a browser:

```sh
curl -s -i -X POST localhost:3000/api/auth/sign-in/email-otp \
  -H 'content-type: application/json' \
  -d "{\"email\":\"ada@example.com\",\"otp\":\"$(pnpm exec dotenv -e .env -- node scripts/sign-in-code.ts ada@example.com)\",\"username\":\"ada\"}" | grep -i set-cookie
```

`username` is for the first time only.

From your own Node `fetch`, send an `Origin` header matching the app: without one, better-auth answers 403 and logs nothing.

### The vault

Notes are rows in their owner's database. `pnpm e2e sync` connects two devices to the site: pages where a stand-in plays Obsidian (`apps/obsidian/src/test-support/obsidian-app.fixture.ts`) and the plugin's built file runs. To try the plugin in Obsidian itself, use a vault made for it: build, copy `apps/obsidian/dist` to `.obsidian/plugins/inteligir` in the vault, and connect it on the dashboard.

### X and Raindrop

`X_STAND_IN` and `RAINDROP_STAND_IN` in `.env` name where stand-ins for them answer, which `pnpm e2e plugins` starts itself. Delete a line to connect a real account. X takes `http://127.0.0.1:3000` for a local callback and not `localhost`, so set `BETTER_AUTH_URL` to that.

### The AI model

`AI_GATEWAY_STAND_IN` in `.env` names where a stand-in for Vercel's AI Gateway answers, which `pnpm e2e meaning` and `pnpm e2e workflows` start themselves. To ask the real one, delete the line and set `AI_GATEWAY_API_KEY`.

## Cloud sessions

Start cloud sessions, on this repo alone or in a project thread, on the "kyh" cloud environment; any
other sets nothing up. Its setup script installs dependencies and writes `.env` from each `.env.example`
with fresh secrets. It starts no process and makes no database: carry on from the quickstart. Whatever else a cloud
session needs goes there, not in a `SessionStart` hook, which project threads never run.

## Verify a change end-to-end

Don't stop at typecheck and tests: exercise the actual flow and observe the result. What each check proves, and which a PR needs, is in the `practices-development` skill.

- **While you edit**: `pnpm lint --type-check` checks lint and types together, fast. It misses the generated route types, so run `pnpm typecheck` once on a fresh clone first.
- **Before every push**: `pnpm verify`, the static CI gate.
- **After touching a page or layout**: `pnpm build` too. `verify` doesn't catch request data read outside `<Suspense>`.
- **Against a running server**: `pnpm smoke`, the runtime CI gate, over HTTP. It signs somebody up and deletes them after.
- **For anything a user can see**: `pnpm e2e <flow>` against `pnpm dev:web`. `--list` is the feature map. It writes `.evidence/<flow>/`: cite it in the PR. No flow covers the change: add one to `scripts/e2e/flows.ts`. Each run signs somebody up, whose vault its flows write to, and deletes them after. It drives only a local site and database.

A 429 on sign-in is the auth rate limit (`rateLimit` in `auth.ts`): wait out the window. Where playwright-core's own Chromium is missing, set `E2E_CHROMIUM` to a Chromium binary.

## Platforms

- **Web** (Next.js): `pnpm dev:web`.
- **Obsidian plugin** (Vite): `pnpm -F @repo/obsidian build`. `manifest.json` stays at the repo's root, where Obsidian's directory reads it. A new version there is a release: once it reaches `main` and CI passes, CI publishes it on GitHub.
- **Extension** (WXT): `pnpm dev:extension`. Its options page asks for a site and a save key.

## Surface parity

- **A capability ships on every surface in the same change.** A surface is a way in to the product:
  an app, a command, a tool, an API, a published package. Adding, renaming or removing something, go
  through the list below and say in the PR what changed on each.
- **Define it once, in the contract**: input, output, permission, errors. A command and a tool for
  the same thing share its name and field names.
- **The words move too**: docs, skills, tool descriptions, `--help`, `/llms.txt`.
- **A gap needs its reason in the list.** Fix one your change caused; report any other.

The surfaces here:

- `/mcp`, the connector: what an agent does in the vault. A tag on a call in `packages/service/src/vault/vault-tools.ts` makes it a tool, for a signed-in agent and one with a key alike.
- `/dashboard`: what only the vault's owner does. Connecting devices, keys, plugins, workflows, removal and deleting the account are never tools: an agent let into the vault must not widen its own access, nor leave orders that outlast it. Reading and editing notes is here and in the connector alike.
- `/api/sync`: what a device with the plugin asks, with a key of its own. `packages/contract/src/vault/device-contract.ts`
- `apps/obsidian`: keeps a vault level with the site, through `/api/sync`, and is where the owner searches by meaning, sees related notes and has topic pages written. An agent does the first two with the connector, and writes a topic page itself with `search_notes` and `create_note`: it is a model already, and needs no second one paid for. Turning search by meaning on or off is the owner's alone and never a tool: it sends every note to a model and costs money.
- `/api/save`: adds a web page, with a key that opens nothing else. It is also the webhook other apps send links to.
- `/api/hooks/<key>`: takes what another app sends and keeps it as an event, for workflows. Its key is in the address and opens nothing else.
- `/api/plugins/sync`: brings in what is new in the accounts people connected. A schedule calls it. Anyone may, because it does nothing until a run is due.
- `apps/extension`: saves the page in the tab, through `/api/save`.
- `/share`: saves a link Android's Share menu brings, as the signed-in owner. It asks first, because any page can link to it.

Agents save a page with the connector's `save_page`. All of them end in `packages/service/src/pages/save-web-page.ts`.

## Structure

```
apps/
  web/          # Next.js: the home page, the dashboard, sign-in and every route
  obsidian/     # The Obsidian plugin: Obsidian's files, storage and settings around vault-sync
  extension/    # WXT browser extension; own AGENTS.md
packages/
  contract/     # oRPC contract: zod inputs, outputs, errors, tool meta
  service/      # Implements the contract; better-auth (src/auth/auth.ts), the connector, keys, plugins (src/plugins), the event log (src/events), workflows (src/workflows), search by meaning (src/meaning), topic pages (src/topics), env
  page-reader/  # A web page's HTML in, Markdown and its images' addresses out; no network
  vault-sync/   # What a device does to stay level with the site: merging, conflicts, deletions; no Obsidian, no DOM
  db/           # Drizzle schema (src/drizzle-schema*.ts) and client
  ui/           # Shared React components (Fluid Functionalism, shadcn layout); own AGENTS.md
scripts/       # What you run by hand: bootstrap, sign-in code, smoke, e2e
.agents/skills/ # practices-*: the upstream practice behind each convention
```

- **The contract is the source of truth.** `@repo/contract` declares each procedure and `@repo/service` implements it. Clients import the contract, never the service; only the service imports `@repo/db`. Lint holds these walls. Adding a procedure: the `practices-orpc` skill.
- **Mutations go through oRPC or the better-auth client**, never Next Server Actions. Each one invalidates the queries it affects in its `onSuccess`; nothing else does.
- **Request data is read under `<Suspense>`** (`getSession()`, `params`, `searchParams`), so the rest of the route prerenders. Never plain-`"use cache"` per-user data. Pages, prefetching and the proxy: the `practices-nextjs` skill.
- **The site compares and the device merges.** The site takes a file only over the version the device last had (`packages/service/src/vault/device-sync.ts`). What both changed is settled on the device (`packages/vault-sync/src/device-sync.ts`).
- **The site's copy is the one store, and what connects to it can be swapped.** Obsidian is the first: whatever keeps files level through `/api/sync` can be another, and a source of events is a plugin in `packages/service/src/plugins`.
- **A production deployment prepares itself**: `apps/web/scripts/prepare-deployment.ts` runs before its build, checks that the Turso settings are there, makes the site's own database and the template if they aren't, and pushes the schema to every database. A preview does none of that, so it needs settings of its own.

## Rules that matter

- **A device's missing files are not deletions.** A device may be half restored, or emptied by another sync. Only a deletion the plugin saw is passed on, and more than 20 within a minute are asked about. A change to `packages/vault-sync` keeps the tests for that (`packages/service/src/vault/device-sync.test.ts`).
- **What a device remembers never goes in the vault or the plugin's own files.** Another sync would carry it to a device with fewer files.
- **The plugin runs on old browsers.** Its bundle targets ES2022, and no newer built-in is polyfilled: phones run whatever their system has.
- **Every row belongs to somebody.** The site holds many people's vaults: a query for one names their `userId`, which comes from the session or key that asked, never from the input.
- **The server fetches a stranger's address only through `packages/service/src/pages/page-fetch.ts`**, which refuses this machine and private networks at every redirect.
- **A saved page is a stranger's text.** Nothing in it may run or load in Obsidian: `packages/page-reader/src/note-article.ts` keeps its tests for that. More in the `practices-pages` skill.
- **What opens an account elsewhere is encrypted in the database** with a key the site derives (`packages/service/src/plugins/connection-store.ts`), and never answered to a client.
- **A note's text goes to a model only while its owner has search by meaning on, or a workflow that asks one**, and only through `packages/service/src/meaning/model.ts`. More in the `practices-ai` skill.
- **A workflow acts on a stranger's text.** What it can change, write and link is held by code, not by its prompt: `packages/service/src/workflows` keeps its tests for that. What Vercel logs of a run is ids alone. More in the `practices-workflows` skill.
- **Never log or answer with a note's text, a path or a secret** outside the call that asked. One exception: with nothing to send email, a sign-in code goes to the logs.
- **Follow the upstream guide, and record it.** The `practices-*` skills, one per area, say how this repo does each thing and link the public page it follows. Read the linked page before building: it is the source of truth. Adding or changing a convention means adding or changing its entry in the same commit. No entry without a link; where upstream is silent, the entry says what the choice rests on.
- **Lint is the rulebook.** Fix the code, not `oxlint.config.ts`. A `// oxlint-disable-next-line rule -- why` needs its reason, and an unused one fails. A recurring review finding becomes a rule in `scripts/lint/repo-plugin.ts`, not a sentence here. Every TypeScript file belongs to a tsconfig, or it lints with `error` types.
- **Make illegal states unrepresentable.** No `any`, `!` or `as`. A switch that names every case ends `default: return x satisfies never`.
- **Env is read only in `env.ts` files**, one per runtime. A new server key goes in the schema in `packages/service/src/env.ts`, `turbo.json` `globalEnv` and `.env.example` together, or `env.test.ts` fails. A server without its database still boots and says what is missing.
- **A vault's tables name nobody.** Each person's vault is a database of its own, with the tables in `packages/db/src/drizzle-schema-vault.ts`. They are reached through `getVaultDb(userId)` alone, and no query or batch touches them and the site's tables together.
- **Statements that belong together go in one `batch`**, never a `transaction`. Every change to the vault's files goes through `changeVault` (`packages/service/src/vault/vault-store.ts`), which may run its callback again: nothing in one reaches outside the vault.
- **The schema is pushed.** `packages/db/src/drizzle-schema*.ts` is the source of truth and `drizzle-kit push` applies it to every database. `pnpm db:push` does so here, and a production deployment before its build, to the site's own database, the template and everyone's, never with `--force`: a rename, or a change that would lose data, stops it and leaves the live site as it was. Every deployed site is pushed to with real data in it, so a schema change only adds, and a new required column has a default. In the vault's tables there is no way past a stop. In the site's own, `pnpm db:push-remote` is one, for whoever runs the site: it prints the plan, waits for a typed `yes` and takes `--hints '<json>'`. Agents are denied it.
- **Tests use real implementations**, database included: no mocks, no component tests. A test sits beside its subject as `*.test.ts`. The `practices-testing` skill has the helpers.
- **Scripts live in the root `scripts/`.** One stays in its workspace only when it is a step of that workspace's own command, or runs on its code and packages.
- **Node runs the TypeScript**: no tsx, loader or build step. Syntax must be erasable (no enums, no parameter properties), a test or script imports no JSX, and imports name the file (`.ts`/`.tsx`).
- **`#/` subpath imports, never tsconfig `paths`.** Code in another workspace goes through that package's `exports` (`@repo/ui/components/ui/button`).
- **knip is a gate.** An export meant for code yet to be written carries `@public` in its TSDoc.
- **New releases wait a day.** To take one sooner, list its exact version under `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`.
- **Actions are locked.** After changing a `uses:`, run `gh actions-lock` and commit `.github/workflows/actions.lock`.

## Commands

`pnpm run` lists every script. The ones to know:

```bash
pnpm bootstrap --yes    # Provision .env + the local databases
pnpm verify             # typecheck · lint · format · knip · test (static CI gate)
pnpm lint:fix           # Autofix lint; pnpm format:fix does formatting
pnpm test               # node:test, on database files it makes afresh
pnpm smoke              # Drive a running app over HTTP (runtime CI gate)
pnpm e2e <flow>         # Drive a feature on its real surface (--list, --all)
pnpm db:push            # Push the Drizzle schema to the local databases
pnpm db:push-remote     # A production site's own database: prints the plan, asks for a typed yes. Never from an agent
pnpm db:reset           # Delete the local databases and make them again
cd packages/ui && pnpm dlx shadcn@latest add @fluid/base/<component>
```
