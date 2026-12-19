# 0020. Schema by push, with row-level security on

Status: Accepted, 2026-12-19

## Context

With no users, migrations are overhead.

## Decision

- The schema ships by `drizzle-kit push`. A second push must plan nothing.
- Every table is `pgTable.withRLS(...)` with no policy: only the server's role reaches data.
- Push never edits an existing index's expression or a CHECK in place: drop and re-add.
- The production push (`pnpm db:push-remote`) prints its plan, asks for a typed `yes`, and is run
  only by the owner. Agents never run it.

## Consequences

- A schema change in a PR names what the owner must push after merge.
