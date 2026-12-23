# packages/db

Postgres: the drizzle schema, the client, local Supabase and test databases. Decisions:
`docs/adr/0019`, `0020`.

## Gotchas

- **Never run `pnpm db:push-remote`.** It pushes production. The owner runs it.
- **The schema ships by `drizzle-kit push`; a second push must plan nothing.**
- **Every table is `pgTable.withRLS(...)` with no policy.**
- **Push never edits an existing index's expression, WHERE, opclass or order, nor a CHECK**:
  rename the index or constraint to force a drop and re-add.
- **An extension the schema needs is a line in `sql/extensions.sql`**, applied before drizzle-kit.
- **The client runs `prepare: false`** (Supabase's pooler).
- **Workspace times are `bigint` unix milliseconds; ids are text.** Every workspace table keys on
  `account_id` first and cascades from Better Auth's `user`.
- **`file_search`'s GIN indexes run with `fastupdate` off.**
