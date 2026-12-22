# @repo/db

Postgres: Better Auth's tables, the invite codes, every account's workspace and
the built-in agent's threads, the drizzle client over `POSTGRES_URL`, the push
of its schema and of the extensions the schema leans on, the local Supabase
that runs it, and the suites' databases. Why each ships as it does is this package's
[`AGENTS.md`](AGENTS.md).

## Layout

```
src/drizzle-client.ts      the one Postgres client, pooled, over POSTGRES_URL
src/env.ts                 every variable the client, the scripts and the suites read
src/*-schema.ts            the Postgres schema, one module per area, each table withRLS
src/auth-schema.ts         Better Auth's tables, rate_limit and invite_code
src/workspace-schema.ts      every account's workspace: files, bodies, search, folders, change sets, the op ledger, files, jobs
src/agent-schema.ts        the built-in agent's threads, their events and turns, its spend ledger and the account's switch and filing rules
src/drizzle-relations.ts   every table's relations, where Better Auth's adapter finds its models
src/run-databases.ts       a run's template database pushed once, its clones and their drop: the suites'
src/test-database*.ts      dbSuite, and the node --test global setup and preload that give each suite file a database
sql/extensions.sql         the extensions push applies before the schema
supabase/                  local Supabase: Postgres and its pooler alone, natively, no Docker
scripts/                   push, its second-push check, reset, status and the suites' URL
drizzle.config.ts          Postgres, on POSTGRES_URL_NON_POOLING ?? POSTGRES_URL
```

## Scripts

```bash
pnpm db:start                                # local Postgres 17 on 54622, its pooler on 54629; writes POSTGRES_URL and TEST_POSTGRES_URL to the root .env.database
pnpm db:push                                 # sql/extensions.sql, then drizzle-kit push
pnpm --filter @repo/db push:check            # a second push must plan nothing
pnpm --filter @repo/db studio                # Drizzle Studio on local Postgres
pnpm --filter @repo/db reset                 # the local Postgres POSTGRES_URL names emptied, then pushed; starts one only if none answers
pnpm --filter @repo/db status               # whether Postgres answers where POSTGRES_URL points, from any worktree
pnpm --filter @repo/db stop                 # local Postgres stopped, from the checkout that started it
```

The scripts read the root `.env.database`, then `.env`, and a variable already set
beats both.

> **Never run `push:remote` (`pnpm db:push-remote`).** It reads the root
> `.env.production.local` and pushes the PRODUCTION Postgres: it prints the plan
> (`push --explain`, a dry run that applies nothing, `sql/extensions.sql`
> included) and applies only after a typed `yes`.

## Testing

A suite that reaches Postgres is a `dbSuite`, which runs only with `TEST_POSTGRES_URL` set: the run makes `<its database>__<run>template`
on that server, pushes into it once, gives each suite file a clone as its
`POSTGRES_URL`, and drops them all as it ends. `pnpm db:start` writes it into
the root `.env.database` (`scripts/test-url.ts`), which the `test` script loads,
so the suites run after a bootstrap; unset they skip, and under `CI` the helper
throws instead. A workspace takes the same with
`--test-global-setup=./node_modules/@repo/db/src/test-database.ts` (the flag
takes a path, not a package) and `--import @repo/db/test-database-file` in its
`test` script.

```bash
pnpm --filter @repo/db test                                                                             # on the server .env.database names
TEST_POSTGRES_URL=postgres://postgres:postgres@127.0.0.1:54622/<name> pnpm --filter @repo/db test       # on one of your own
```

`schema-rls.test.ts` fails while any table of the pushed schema leaves row-level
security off.
