# AGENTS.md

**Inteligir** is a personal workspace for notes, plans and saved pages. Each account is one person's.

- **Folders and files.** A file is a note, saved page, PDF, image, recording or video. Its kind is
  set when it's made, like a file extension. A folder holds files and other folders.
- **Properties and views.** Any file can hold typed properties (a status, a date, a relation to
  other files). A property name has one type across the workspace. A folder shows its files as a
  table, board, list, gallery, calendar, timeline or chart, and a smart folder does the same over
  every file.
- **The agent.** Every action in the UI is also a tool. The built-in agent calls those tools, and so
  do the person's own Claude or ChatGPT through the connector, and the command line.
- **Automation.** Rules that run when a property changes, properties that fill themselves, and
  routines: agent work on a schedule.
- **Surfaces.** The web, the Mac app and the iPhone app do the same things. The browser extension
  saves pages.

One Next.js app on Vercel over Postgres on Supabase. The app has no users yet, so change a format
or a schema outright: no migration, no compatibility code.

Why things are the way they are: [`docs/adr/`](docs/adr/README.md). Words: `CONTEXT.md`. Commands
in depth: `docs/development.md`. Release steps: `docs/releasing.md`.

## How we work

The same text in every kyh repo: change it in `kyh/init` first, then copy it out. A stricter rule
elsewhere in this repo wins.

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

## Map

```
apps/web               the Next.js app: site, API routes, crons, the built-in agent (agent/), the workspace UI (src/workspace)
apps/desktop           the Mac app: Electron window on the site's /workspace, origin pin, menu, updater
apps/mobile            the iPhone app: native navigation and lists, share sheet, editor and views in Expo DOM
apps/cli               the `inteligir` command: the tagged tools over /v1, signed in by device code
apps/extension         the Chromium extension: capture to /v1 on the browser's sign-in
packages/contract      the client-safe oRPC contract and the workspace model every surface parses
packages/service       the server: accounts, /v1, the workspace store, files, jobs, fills, connector, agent tools
packages/vault-engine  keeps a synced copy of an Obsidian vault for Claude, on a disk of its own; `@repo/service` runs it
packages/db            Postgres schema (drizzle), client, local Supabase, test databases
packages/editor        the Plate editor and the markdown dialect
packages/views         views and property editors, drawn the same on web, Mac and iPhone
packages/page-reader   reads a web page into an article, over linkedom
packages/client        shared device logic above the contract: caches, save queue, agent threads
packages/ui            shared components on Base UI, Fluid Functionalism
tools/repo-guards      cross-workspace fitness tests (product words)
.agents/skills         practices-*: the upstream guide behind each convention, with its link
```

## Surface parity

The same text in every kyh repo with more than one way in, up to the list of surfaces: change it in
`kyh/init` first, then copy it out.

- **A capability ships on every surface in the same change.** A surface is a way in to the product:
  an app, a command, a tool, an API, a published package. Adding, renaming or removing something, go
  through the list below and say in the PR what changed on each.
- **Define it once, in the contract**: input, output, permission, errors. A command and a tool for
  the same thing share its name and field names.
- **The words move too**: docs, skills, tool descriptions, `--help`, `/llms.txt`.
- **A gap needs its reason in the list.** Fix one your change caused; report any other.

The surfaces here:

- **Tools** (the built-in agent, the connector and the command line): one tag reaches all three
  (ADR 0016). Tag the procedure in `packages/service/src/workspace/workspace-tools.ts`, name it in
  `WORKSPACE_TOOLS` (`@repo/contract/workspace/agent-tools`) and give it a line in
  `packages/service/src/agent/prompt/built-in-agent.md`.
- **Not tools**: steps that move bytes or belong to one device; the account, its devices and its
  connected assistants; the built-in agent's own threads; reads only a screen's cache needs.
- **Web, Mac and iPhone** do the same things (ADR 0004). The Mac app shows the web's workspace; the
  iPhone app is built separately, so it needs its own change.
- **The vault** (`/vault`, its connector and its save address) is on the web alone: it connects
  Obsidian to Claude, holds nothing of the workspace, and is off unless `VAULT_ENABLED` is set
  (ADR 0044).
- **The extension** only saves pages.

## Quickstart

```sh
pnpm install && pnpm bootstrap --yes   # .env, local Postgres, schema, seeded login; safe to rerun
pnpm dev:web                           # http://localhost:5174 (pinned)
pnpm dev                               # the Mac app's window on it
```

pnpm 12 downloads Node 26. No Docker: local Postgres is Supabase's native runtime. Edit the root
`.env` only (restart `pnpm dev:web` after). `pnpm db:start` writes `.env.database` with
`POSTGRES_URL` and `TEST_POSTGRES_URL`, so `pnpm test` runs the database suites.

Seeded login `dev@inteligir.local`. Sign-in is a mailed six-digit code; `pnpm sign-in-code` prints
one. Headless session:

```sh
curl -s -c jar localhost:5174/api/auth/sign-in/email-otp -H 'content-type: application/json' \
  -d "{\"email\":\"dev@inteligir.local\",\"otp\":\"$(pnpm --silent sign-in-code)\"}"
```

`DEV-INVITE` opens one more account at `/app/sign-up`. Set `RATE_LIMIT_DISABLED=true` in `.env`
for scripts that loop. Explore the site with a browser agent of your own (`practices-development`).

## Cloud sessions

The same text in every kyh repo: change it in `kyh/init` first, then copy it out.

Start cloud sessions, on this repo alone or in a project thread, on the "kyh" cloud environment; any
other sets nothing up. Its setup script installs dependencies, writes `.env` from each `.env.example`
with fresh secrets, adds the user Postgres runs as (sessions are root) and links the Vercel Blob
stores without a real key. It starts no process: carry on from the quickstart. Whatever else a cloud
session needs goes there, not in a `SessionStart` hook, which project threads never run.

An app with a Vercel Blob store names it in its `.env.example`: `BLOB_STORE_ID` and, commented out,
`VERCEL_PROJECT_ID`, `VERCEL_ORG_ID` and `VERCEL_GIT_REPO_SLUG` (this repo's name). They are ids, not
secrets. The setup script links every app that has all four, so a new store needs those lines and no
change to the environment. Cloud sessions then read and write the live store. The script skips ids
that name another repo, so a new repo made from `kyh/init` never writes to init's store: replace all
four values, or delete the lines. Never add them where this guide's own rules forbid it.

## Verify a change

```sh
pnpm format:fix && pnpm verify                 # typecheck, lint, knip, format, test, build
TURBO_SCM_BASE=<base> pnpm verify:affected     # only what a change reaches
pnpm smoke                                     # deployment legs against :5174 (PORT for another)
pnpm e2e --list                                # the UI flows; `pnpm e2e <flow>` drives one, evidence in .evidence/
```

A change a user can see is tested end to end with a flow, cited in the PR; add one if none covers it. CI runs
`verify` then `smoke` on `next start`. A push to main deploys production after CI.

| Surface        | Dev command          | Agent can verify at runtime?            |
| -------------- | -------------------- | --------------------------------------- |
| Site, server   | `pnpm dev:web`       | Yes: curl, `pnpm smoke`, service suites |
| Workspace UI   | `pnpm dev:web`       | Yes: `pnpm e2e`, node suites            |
| Connector      | `pnpm dev:web`       | Yes: an MCP client on `/mcp`            |
| Command line   | `pnpm cli`           | Yes, against `pnpm dev:web`             |
| Built-in agent | `pnpm dev:web`       | Yes, over eve's mock model              |
| Mac app        | `pnpm dev`           | Yes: `pnpm e2e desktop-shell`, suites   |
| Extension      | `pnpm dev:extension` | Suites only                             |
| iPhone         | `pnpm dev:mobile`    | Simulator and suites                    |

## Hard rules

- **Never run `pnpm db:push-remote`.** It pushes the production database. The owner runs it.
- **Never add the Blob store's ids to `.env.example`** (Cloud sessions). `/api/cron/housekeeping`
  deletes the files of accounts its database doesn't have, so a local database on the production
  store would delete real people's files. Off Vercel, files stay in the local folder.
- **`pnpm format:fix` before the gates.**
- **A change a user can notice updates `CHANGELOG.md` `## Unreleased`**, saying what to do about
  anything that changed or went away.
- **Product copy uses the user's words**: never git, commit, repo, terminal, CLI, MCP, vault or
  markdown engine terms, and never the names of reference products
  (`tools/repo-guards/src/product-words.test.ts`).
- **No `any`, no non-null `!`, no type assertions.** Parse or narrow. Kebab-case filenames.
- **Return types are inferred, or annotated after the parameters.** Never write a function's type
  twice (`const f: (a: A) => R = (a: A) => …`).
- **Comments say why, not what**, and only where the code is tricky.
- **Imports name the file**: `#/` aliases from `package.json` `imports`, relative imports with
  `.ts`/`.tsx`, other workspaces through their `exports`. No tsconfig `paths`.
- **`@repo/contract` is client-safe**: no node, react, server or drizzle imports.
- **Env is read only in `env.ts` files** (lint), one per runtime; each turns a blank value into
  unset. The server's keys go in `packages/service/src/env.ts`'s schema.
- **`authClient` throws every refusal**; a form reads it with `answerOf` (`apps/web/src/lib/auth-client.ts`).
  No Server Actions. Both are lint rules (`scripts/lint/inteligir-plugin.ts`), as a recurring review
  finding should become.
- **knip is a gate**: every file reachable, every export used.
- **Every UI action is also a tool** ([Surface parity](#surface-parity)).
- **Native apps release from the owner's machine.** Agents run `pnpm release --check` only.
- **A decision someone could make differently gets an ADR** in the same commit.
