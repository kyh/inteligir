# AGENTS.md

**Inteligir** is a server a person deploys to their own Vercel account. It keeps a synced copy of
their Obsidian vault, so an agent in the cloud can read and edit it, and web pages can be saved into
it. One deployment has one owner and one vault.

One Next.js app over Postgres. Beside it, in a Vercel Sandbox with a disk, the engine runs Obsidian's
own sync client. Why: [`docs/adr/`](docs/adr). Setting one up: [README](README.md).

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
apps/web               the Next.js app: the owner's page, sign-in, consent, and every route
apps/extension         the browser extension: sends the page you're on to the save address
packages/contract      the client-safe oRPC contract the page, the site and the engine parse
packages/service       the server: sign-in, the connector, keys, saving (`src/pages` reads
                       the web), and starting the engine
packages/vault-engine  the engine: the vault's files, Obsidian's client and the guards around it
packages/page-reader   a web page's HTML in, Markdown and the list of its images out; no network
packages/db            Postgres schema (drizzle), migrations, client, local Supabase, test databases
packages/ui            shared components on Base UI, Fluid Functionalism
scripts                `pnpm e2e` and the lint rules of our own
```

In `apps/web`, `scripts/prepare-deployment.ts` runs before the live site's build: it checks for
`OWNER_PASSWORD` and applies the migrations. A preview skips it, so it needs a database of its own.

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

- **The connector** (`/mcp`): what an agent does in the vault. One tag in
  `packages/service/src/vault/vault-tools.ts` makes a call a tool, for a signed-in agent and one with
  a key alike.
- **The page** (`/`): what only the owner does. Obsidian's sign-in, the vault, two-way sync, keys and
  removal are no tools.
- **The save address** (`/v1/vault/save`): adds a page with a key that opens nothing else. The
  extension calls it. Agents save with the connector's `save_page`.
- **The share page** (`/share`): where Android's Share menu brings a link. It asks before it saves,
  because any page can link to it.

## Quickstart

```sh
pnpm install && pnpm bootstrap   # .env, local Postgres and its tables; safe to rerun
pnpm dev                         # http://localhost:5174 (pinned)
```

pnpm 12 downloads Node 26. No Docker: local Postgres is Supabase's native runtime. Edit the root
`.env` only, and restart `pnpm dev` after. `pnpm db:start` writes `.env.database` with `POSTGRES_URL`
and `TEST_POSTGRES_URL`, so `pnpm test` runs the database suites.

Set `VAULT_CLIENT_COMMAND` in `.env` to the full path of
`packages/vault-engine/src/test-support/fake-ob.fixture.ts` to work with a stand-in for Obsidian: any
email signs in with `right password`. Without it the engine installs Obsidian's client and signs in
for real.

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
pnpm format:fix && pnpm verify   # typecheck, lint, knip, format, test, build
pnpm e2e                         # the whole set-up in a browser, pictures in .evidence/
```

`pnpm e2e` drives a site already running with the stand-in and no vault set up, on `PORT` or 5174,
and needs its `OWNER_PASSWORD`. A change a user can see gets a step there. CI runs both. A push to
main deploys inteligir.com after CI.

After a schema change, `pnpm db:generate` writes its migration. Every deployed site applies it to
real data, so a migration only adds, or moves what it takes away.

## Hard rules

- **Never publish Obsidian's client**, in a bundle, an image or this repository: its licence forbids
  it. The engine installs it from npm on its own disk, at the versions `client/` pins.
- **A copy that may be incomplete is never synced.** The client reads a missing file as deleted and
  deletes it everywhere. Any change to `synced-vault.ts` or `sync/` keeps the tests for that.
- **The site fetches a stranger's address only through `packages/service/src/pages/page-fetch.ts`**,
  which refuses private networks at every redirect.
- **A saved page is a stranger's text.** Nothing in it may run in Obsidian: `note-article.ts` keeps
  its tests for that.
- **Never log or answer with a note's text, a path or a password** outside the call that asked.
- **Never write to the production database.** A deployment does that.
- **`pnpm format:fix` before the gates.**
- **No `any`, no non-null `!`, no type assertions.** Parse or narrow. Kebab-case filenames.
- **Return types are inferred, or annotated after the parameters.** Never write a function's type
  twice (`const f: (a: A) => R = (a: A) => …`).
- **Comments say why, not what**, and only where the code is tricky.
- **Imports name the file**: `#/` aliases from `package.json` `imports`, relative imports with
  `.ts`/`.tsx`, other workspaces through their `exports`. No tsconfig `paths`.
- **`@repo/contract` is client-safe**: no node, react, server or drizzle imports.
- **Env is read only in `env.ts` files** (lint), one per runtime; each turns a blank value into
  unset. The server's keys go in `packages/service/src/env.ts`'s schema and `turbo.json`.
- **`authClient` throws every refusal**; a form reads it with `answerOf` (`apps/web/src/lib/auth-client.ts`).
  No Server Actions. Both are lint rules (`scripts/lint-plugin.ts`), as a recurring review finding
  should become.
- **knip is a gate**: every file reachable, every export used.
- **A decision someone could make differently gets an ADR** in the same commit.
