---
name: practices-drizzle
description: This repo's Drizzle conventions, each with the upstream page it follows: the schema flow, connections, SQLite. Use before changing the database schema, the drizzle config or connection options.
---

# Drizzle practices

Each entry is a convention, where it lives, and the upstream page it follows. Read the page before you build on an entry: the page wins. `AGENTS.md` → Rules that matter says how to add or change one.

## Schema flow

- **Codebase first, pushed** (Drizzle's migrations option 2): the TypeScript schema is the source of truth and `drizzle-kit push` applies it to each database: the local ones, the tests', CI's and, before its build, a production deployment's. `packages/db/src/drizzle-schema*.ts`, `packages/db/src/push-schema.ts` · [Migrations](https://orm.drizzle.team/docs/migrations)
- App tables are declared with `snakeCase.table`, which maps camelCase keys to snake_case columns; the auth tables name each column, as better-auth's generator writes them. `packages/db/src/drizzle-schema-site.ts` · [Schema: casing](https://orm.drizzle.team/docs/sql-schema-declaration#camel-and-snake-casing)
- There are two kinds of database: the site's own, `getSiteDb`, and one for each person's vault, `getVaultDb`, whose tables name nobody. Each kind has its own schema files, and a push is told one kind, because it removes the empty tables it isn't told of. `packages/db/src/schema-files.ts`, `packages/db/src/drizzle-client.ts` · [Config file](https://orm.drizzle.team/docs/drizzle-config-file), [Turso: database per tenant](https://turso.tech/multi-tenancy)
- A person's database is named `inteligir-` and their username, which is also their id. It is copied from a template as they sign up, so it is whole from the start and no request changes a schema. A deployment pushes the template first, then everyone's. `packages/db/src/vault-databases.ts`, `packages/db/src/push-databases.ts`, `packages/db/src/database-places.ts` · [Turso: create a database](https://docs.turso.tech/api-reference/databases/create)
- Never `--force`: a push that would lose data, or can't tell a rename from a new column, then stops with exit code 2 and prints the hints that settle it. SQLite adds a required column only with a default; without one, a push asks to empty the table. `pnpm db:push-remote --hints '<json>'` · [drizzle-kit push](https://orm.drizzle.team/docs/drizzle-kit-push)
- CI pushes twice, and fails if the second push has anything to change in either kind. `packages/db/src/check-push.ts` · [drizzle-kit push](https://orm.drizzle.team/docs/drizzle-kit-push)

## Connections

- The client is the default `@libsql/client` through `drizzle-orm/libsql`. It opens `file:` URLs, so development, tests and CI use files with no server and no token, and production `libsql://` URLs made from the organization and the group. It is opened on first use, because a build has neither. `packages/db/src/drizzle-client.ts` · [Connect: Turso](https://orm.drizzle.team/docs/connect-turso), [libSQL TS reference](https://docs.turso.tech/sdk/ts/reference)
- One setting, `TURSO_API_TOKEN`, opens everything at Turso: the site has it make a token for the whole group, which ends in two days, and asks for another each day it runs. So nothing lasting opens the databases by itself, and an instance's first query waits for one more request. `packages/db/src/turso.ts` · [Turso: group tokens](https://docs.turso.tech/api-reference/groups/create-token), [platform tokens](https://docs.turso.tech/api-reference/tokens/create)
- A relative `file:` URL counts from the working directory. Every workspace that opens the database sits two levels down, so `file:../../packages/db/local.db` names one file from each. `.env.example` · [libSQL TS reference](https://docs.turso.tech/sdk/ts/reference)
- Queries go through undici's `fetch` and not the global one, which Next replaces with its own: that one fails a query still open when a prerender ends. Each ends after 30 seconds, so the asker can try again. `packages/db/src/drizzle-client.ts` · [Next.js: fetch](https://nextjs.org/docs/app/api-reference/functions/fetch), [undici](https://undici.nodejs.org/#/docs/api/Fetch)
- Statements that belong together are one `batch`, never a `transaction`. Turso ends an interactive one after 5 seconds, and it holds every other write back meanwhile. On a local file the driver waits for a lock without letting go of the thread, so two at once in one process fail. `packages/service/src/vault/vault-store.ts` · [Batch API](https://orm.drizzle.team/docs/batch-api), [libSQL: interactive transactions](https://docs.turso.tech/sdk/ts/reference#interactive-transactions)
- A change that reads before it writes claims the vault's next revision as its batch's first statement, which fails if another change took it, and then starts over. `changeVault` · [SQLite: upsert](https://www.sqlite.org/lang_upsert.html)
- One query never reads the texts of many files: Turso's server answers 10 MB at once by default. `packages/service/src/vault/search.ts` · [libsql-server](https://github.com/tursodatabase/libsql/blob/main/docs/USER_GUIDE.md), whose `--max-response-size` sets it

## SQLite

- `lower` changes A to Z alone, so what is compared in any case is kept in lower case by the app: a file's `name`, and `folded`, its text, where that differs from what `lower` gives. `packages/db/src/drizzle-schema-vault.ts` · [SQLite: lower](https://www.sqlite.org/lang_corefunc.html#lower)
- A row's long columns are declared last, because SQLite reads through them to reach the ones after. `vault_file` · [SQLite: file format, overflow pages](https://www.sqlite.org/fileformat2.html#cell_payload_overflow_pages)
- Times are `integer` in milliseconds, and lists and objects `text` as JSON: better-auth's adapter doesn't write arrays for SQLite itself. `packages/db/src/drizzle-schema-auth.ts` · [SQLite column types](https://orm.drizzle.team/docs/column-types/sqlite)
