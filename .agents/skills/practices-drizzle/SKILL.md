---
name: practices-drizzle
description: How this repo does Drizzle and the public docs each convention follows (the schema flow, row-level security and connections). Use before changing the database schema, the drizzle config, connection options or the push scripts, so the change follows the current upstream guide.
---

# Drizzle practices

How this repo does it, and the public guide each choice follows. Each row is a convention, where it lives, and the upstream page that documents it.

- **Read the linked page before you build.** The link is the source of truth, not the row. If upstream has moved on, follow upstream and update the row.
- **Change the row with the code.** Adopting, dropping or changing a convention changes its row in the same commit.
- **No row without a link.** Where upstream is silent, the row says what the choice rests on instead.

## Schema flow

| Practice                                                                                                                                                                   | Where                                                               | Upstream                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **Migrations option 2: codebase first, push.** The TypeScript schema is the source of truth and `drizzle-kit push` applies it. No migration files exist.                   | `packages/db/src/*-schema.ts`, `pnpm db:push`                       | [Migrations](https://orm.drizzle.team/docs/migrations)             |
| `push --explain` is a dry run: it prints the plan and `sql/extensions.sql` and applies neither. A real push applies the extensions first, since drizzle-kit declares none. | `packages/db/scripts/push.ts`, `packages/db/sql/extensions.sql`     | [drizzle-kit push](https://orm.drizzle.team/docs/drizzle-kit-push) |
| A production push prints its plan first and applies only after a typed `yes`. Agents are denied the command.                                                               | `packages/db` `push:remote`, `.claude/settings.json`                | [drizzle-kit push](https://orm.drizzle.team/docs/drizzle-kit-push) |
| CI pushes to an empty database, then proves a second push would change nothing. Push has no history to diff, so idempotence is the check.                                  | `packages/db/scripts/check-push.ts`, `.github/workflows/ci.yml`     | [drizzle-kit push](https://orm.drizzle.team/docs/drizzle-kit-push) |
| Every table is `pgTable.withRLS(...)` with no policy, so Supabase's API roles read none; a suite fails on a pushed table without it.                                       | `packages/db/src/*-schema.ts`, `packages/db/src/schema-rls.test.ts` | [Row-level security](https://orm.drizzle.team/docs/rls)            |

## Connections

| Practice                                                                                                                                                                                                                                                           | Where                               | Upstream                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- | ---------------------------------------------------------------------------- |
| The runtime client is postgres.js with `prepare: false`: production sits behind Supabase's transaction-mode pooler, which supports no prepared statements.                                                                                                         | `packages/db/src/drizzle-client.ts` | [Drizzle with Supabase](https://orm.drizzle.team/docs/connect-supabase)      |
| The pool is capped (`max`, `idle_timeout`).                                                                                                                                                                                                                        | `packages/db/src/drizzle-client.ts` | [postgres.js](https://github.com/porsager/postgres)                          |
| drizzle-kit takes the direct `POSTGRES_URL_NON_POOLING` when set, with a 5s `lock_timeout` passed as a libpq `options` parameter, so a push fails fast instead of queueing behind a lock. Drizzle's docs are silent on session parameters; this rests on Postgres. | `packages/db/drizzle.config.ts`     | [libpq: options](https://www.postgresql.org/docs/current/libpq-connect.html) |
