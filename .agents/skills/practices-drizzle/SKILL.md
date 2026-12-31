---
name: practices-drizzle
description: This repo's Drizzle conventions, each with the upstream page it follows: the schema flow, migrations, connections. Use before changing the database schema, a migration, the drizzle config or connection options.
---

# Drizzle practices

Each entry is a convention, where it lives, and the upstream page it follows. Read the page before you build on an entry: the page wins. `AGENTS.md` → Rules that matter says how to add or change one.

## Schema flow

- **Codebase first, generated migrations** (Drizzle's migrations option 4): the TypeScript schema is the source of truth, `drizzle-kit generate` writes the SQL, and it is applied at run time, because each person's deployment brings its own database up to date. `packages/db/src/drizzle-schema*.ts`, `packages/db/migrations` · [Migrations](https://orm.drizzle.team/docs/migrations)
- App tables are declared with `snakeCase.table`, which maps camelCase keys to snake_case columns; the auth tables name each column, as better-auth's generator writes them. `packages/db/src/drizzle-schema.ts` · [Schema: casing](https://orm.drizzle.team/docs/sql-schema-declaration#camel-and-snake-casing)
- A migration that needs an extension makes it itself, so every Postgres it runs on has to offer that extension: CI runs pgvector's own image. `.github/workflows/ci.yml` · [pgvector: Docker](https://github.com/pgvector/pgvector#docker)
- One function applies them everywhere: the local databases, CI and, before its build, a production deployment. It connects directly, past a pooler, when the host gives such a URL. `packages/db/src/migrate-database.ts`, `apps/web/scripts/prepare-deployment.ts` · [Migrations](https://orm.drizzle.team/docs/migrations)
- CI writes a migration and fails if there was one to write, so a schema change can't land without it. `.github/workflows/ci.yml` · [drizzle-kit generate](https://orm.drizzle.team/docs/drizzle-kit-generate)

## Connections

- The runtime client is postgres.js with `prepare: false`, because production sits behind a transaction-mode pooler, and a capped pool. Each connection carries one query at a time (`max_pipeline: 1`), because Supabase's pooler can leave queries sent together unanswered, and `query_timeout`, in seconds, ends a query that gets no answer, so the asker can try again. `packages/db/src/drizzle-client.ts` · [postgres.js](https://github.com/porsager/postgres), [Supabase: transaction mode limitations](https://supabase.com/docs/guides/database/connecting-to-postgres#transaction-mode-limitations)
- A migration connects with a 5s `lock_timeout`, so it fails fast instead of queueing behind a lock. `packages/db/src/migrate-database.ts` · [Postgres: lock_timeout](https://www.postgresql.org/docs/current/runtime-config-client.html#GUC-LOCK-TIMEOUT)
