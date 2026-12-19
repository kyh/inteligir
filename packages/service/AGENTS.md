# packages/service

The server code `apps/web` serves: accounts, `/v1`, the workspace store, files, jobs, fills, the
connector and the agent's tools. Decisions: `docs/adr/` (0016, 0017, 0019–0024, 0027).

## Gotchas

- **Every env key is one zod schema** (`src/env.ts`), optional or defaulted, and `turbo.json`
  `globalEnv` plus `.env.example` list exactly those keys (a suite checks).
- **Auth trusts only the deployment's origin** (`APP_URL`, Vercel's URLs), never a request's `Host`.
  The caller's IP on Vercel is `x-vercel-forwarded-for`.
- **A code sign-in checks the request's origin in `hooks.before`**: Better Auth doesn't on spend.
- **Only Better Auth's own read slides a session**; the app's reads pass `disableRefresh`.
- **Rate-limit windows live in Postgres's `rate_limit` and stay within 60 s**, Better Auth's prune
  window, except the OAuth registration hour.
- **Mail sends only with `EMAIL_MODE=resend`**; unset, it logs outside production and refuses in it.
- **`/mcp` checks Origin, then token, then method, then budget.** A token re-reads its grant on
  every call.
- **`/v1` admits a call once** (`src/rpc/admit.ts`): build floor, door, session, per-minute budget.
  No CORS.
- **Nothing inside a workspace write awaits the network.** Fetches, models and file stores run
  after commit, from jobs. A write waits 5 s for the account's lock, then is refused as busy.
- **An id list goes to Postgres as one array parameter**, never spread.
- **A cron route answers only Vercel Cron's bearer**, and none without `CRON_SECRET`.
- **A fill judges every redirect hop's address** before fetching it (no private hosts).
- **The agent's mock model answers only with `AGENT_MOCK_MODEL` off Vercel.**
- **The listing SQL is held to the contract's in-memory model by a seeded parity suite**
  (`workspace-parity.test.ts`): change both together.

## Tests

Database suites run on `TEST_POSTGRES_URL` (`pnpm db:start` writes it). Run one file with
`node --test src/path/file.test.ts` from this folder.
