---
name: practices-drizzle
description: This repo's Drizzle conventions, each with the upstream page it follows: the schema flow, migrations, connections. Use before changing the database schema, a migration, the drizzle config or connection options.
---

# Drizzle practices

Each entry is a convention, where it lives, and the upstream page it follows. Read the page before you build on an entry: the page wins. `AGENTS.md` → Rules that matter says how to add or change one.

## Schema flow

- **Codebase first, generated migrations** (Drizzle's migrations option 4): the TypeScript schema is the source of truth, `drizzle-kit generate` writes the SQL, and it is applied at run time, because each person's deployment brings its own database up to date. `packages/db/src/drizzle-schema*.ts`, `packages/db/migrations` · [Migrations](https://orm.drizzle.team/docs/migrations)
- App tables are declared with `snakeCase.table`, which maps camelCase keys to snake_case columns; the auth tables name each column, as better-auth's generator writes them. `packages/db/src/drizzle-schema.ts` · [Schema: casing](https://orm.drizzle.team/docs/sql-schema-declaration#camel-and-snake-casing)
- There are two sets of tables and migrations: the site's, and the vault's, which name no person, so that each person's vault can be a database of its own. A database records each set in a table of its own, and one owner's site holds both. `packages/db/drizzle.config.ts`, `packages/db/drizzle-vault.config.ts` · [Multiple configs](https://orm.drizzle.team/docs/drizzle-config-file), [Turso: database per tenant](https://turso.tech/multi-tenancy)
- On a site with accounts each person's vault is a database of its own, `getVaultDb`, named `inteligir-` and their slug, which is also their id. It is copied from a template as they sign up, so it is whole from the start and no request runs a migration. A deployment brings the template up to date first, then everyone's. `packages/db/src/vault-databases.ts`, `packages/db/src/vault-url.ts` · [Turso: create a database](https://docs.turso.tech/api-reference/databases/create), [group tokens](https://docs.turso.tech/api-reference/groups/create-token)
- One function applies them everywhere: the local databases, CI and, before its build, a production deployment. `packages/db/src/migrate-database.ts`, `apps/web/scripts/prepare-deployment.ts` · [Migrations](https://orm.drizzle.team/docs/migrations)
- CI writes a migration and fails if there was one to write, so a schema change can't land without it. `.github/workflows/ci.yml` · [drizzle-kit generate](https://orm.drizzle.team/docs/drizzle-kit-generate)

## Connections

- The client is the default `@libsql/client` through `drizzle-orm/libsql`. It opens `file:` URLs, so development, tests and CI use a file with no server and no token, and production a `libsql://` URL and its token. It is opened on first use, because libSQL refuses a missing URL and a build has none. `packages/db/src/drizzle-client.ts` · [Connect: Turso](https://orm.drizzle.team/docs/connect-turso), [libSQL TS reference](https://docs.turso.tech/sdk/ts/reference)
- A relative `file:` URL counts from the working directory. Every workspace that opens the database sits two levels down, so `file:../../packages/db/local.db` names one file from each. `.env.example` · [libSQL TS reference](https://docs.turso.tech/sdk/ts/reference)
- Queries go through undici's `fetch` and not the global one, which Next replaces with its own: that one fails a query still open when a prerender ends. Each ends after 30 seconds, so the asker can try again. `packages/db/src/drizzle-client.ts` · [Next.js: fetch](https://nextjs.org/docs/app/api-reference/functions/fetch), [undici](https://undici.nodejs.org/#/docs/api/Fetch)
- Statements that belong together are one `batch`, never a `transaction`. Turso ends an interactive one after 5 seconds, and it holds every other write back meanwhile. On a local file the driver waits for a lock without letting go of the thread, so two at once in one process fail. `packages/service/src/vault/vault-store.ts` · [Batch API](https://orm.drizzle.team/docs/batch-api), [libSQL: interactive transactions](https://docs.turso.tech/sdk/ts/reference#interactive-transactions)
- A change that reads before it writes claims the vault's next revision as its batch's first statement, which fails if another change took it, and then starts over. `changeVault` · [SQLite: upsert](https://www.sqlite.org/lang_upsert.html)
- One query never reads the texts of many files: Turso's server answers 10 MB at once by default. `packages/service/src/vault/search.ts` · [libsql-server](https://github.com/tursodatabase/libsql/blob/main/docs/USER_GUIDE.md), whose `--max-response-size` sets it

## SQLite

- `lower` changes A to Z alone, so what is compared in any case is kept in lower case by the app: a file's `name`, and `folded`, its text, where that differs from what `lower` gives. `packages/db/src/drizzle-schema-vault.ts` · [SQLite: lower](https://www.sqlite.org/lang_corefunc.html#lower)
- A row's long columns are declared last, because SQLite reads through them to reach the ones after. `vault_file` · [SQLite: file format, overflow pages](https://www.sqlite.org/fileformat2.html#cell_payload_overflow_pages)
- Times are `integer` in milliseconds, and lists and objects `text` as JSON: better-auth's adapter doesn't write arrays for SQLite itself. `packages/db/src/drizzle-schema-auth.ts` · [SQLite column types](https://orm.drizzle.team/docs/column-types/sqlite)
