# @repo/service

The cloud's code, which `apps/web` serves: the environment it reads, one zod
schema in `src/env.ts`, accounts on Better Auth over Postgres, the connector,
`/v1/rpc`, the workspace's reads and writes on Postgres, its files, jobs and
fills, and the built-in agent's side of eve.
Its decisions are this package's [`AGENTS.md`](AGENTS.md).

## Layout

```
src/env.ts              every key the cloud reads, parsed once
src/app-url.ts          the deployment's one origin: Better Auth's baseURL, llms.txt's connector
src/rate-limit.ts       the app's own windows on Better Auth's rate_limit table
src/auth/auth.ts        the two Better Auth instances, the session reads, the token strip
src/auth/auth-route.ts  /api/auth/*: the routes a client calls, a 404 to the rest
src/auth/invite.ts      POST /api/sign-up/code, then /api/sign-up: claim the invite, forward, release on failure
src/auth/send-email.ts  the sign-in code's one transport, in EMAIL_MODE's way
src/auth/delete-account.ts account.delete: the mailed code checked by a fresh sign-in, then deleteUser
src/auth/oauth.ts       the connector's sign-in: Better Auth's OAuth provider and cimd, PKCE
src/mcp/connector-server.ts /mcp: the workspace's tools to a connected assistant, its grant read each call
src/mcp/connector-guidance.ts guidance on each connector tool error: what the assistant should do next
src/seed.ts             pnpm db:seed: the dev account and DEV-INVITE
src/e2e-account.ts    pnpm e2e's own accounts and invite, made and deleted, on a local database only
src/rpc/v1-rpc.ts       /v1/rpc: admit, then the whole contract's rows, a fault in the protocol
src/rpc/admit.ts        the build floor, the door and its session, before a call is read
src/rpc/orpc.ts         the contract's implementer, its context the admitted principal
src/rpc/account-router.ts account.devices.* and account.delete
src/rpc/rpc-refusal.ts  a refusal or fault outside every row, in the RPC protocol
src/rpc/workspace-router.ts the workspace's rows: workspace-read-rows.ts and workspace-write-rows.ts, beside it
src/workspace/workspace-access.ts  reading and writing: the caller, the read-only grant, each refusal's error
src/workspace/workspace-principal.ts who a call is by: a session, a connector grant, an agent turn
src/workspace/workspace-store.ts every workspace write: the account's lock, the sequence, the op ledger, savepoints
src/workspace/file-writes.ts one file's change: every rule, then its rows
src/workspace/workspace-files.ts   notes and files made, organize, Deleted and back, Deleted emptied
src/workspace/workspace-writes.ts  a file's fields written, a device's property ops
src/workspace/workspace-parents.ts the folder a file goes in: its checks, a path's folders made
src/workspace/workspace-rows.ts  a file's rows to and from the workspace model
src/workspace/file-names.ts      the files the workspace's rows name, and touched_at
src/workspace/workspace-listing.ts listings, the rail's counts and titles, under one read snapshot
src/workspace/workspace-reads.ts a file whole or as markdown, an agent's list and search
src/body/sync-body.ts        a device's Yjs update merged into the note's shared body, and what it lacks sent back
src/body/write-body.ts       an agent's edit written over the version it read, laid onto the shared body
src/body/edit-body.ts        an agent's edit by passages, made outside the write and made again if stale
src/workspace/article-body.ts     a page's article set on a body, the note kept
src/blobs/blob-write.ts    a file's reserve and settle: the store's upload URL, then its bytes hashed and kept
src/blobs/blob-store-of.ts   which store keeps files: Blob, a folder off Vercel, or none
src/rpc/file-read-route.ts /v1/blobs/<sha>: HEAD, preconditions and ranges from the row, the bytes streamed
src/workspace/job-queue.ts        the job table: ask, lease under skip locked, finish, retry by backoff
src/jobs/job-kinds.ts        what each kind of job runs, its payload's schema and its tries
src/jobs/drain-jobs.ts       the drain: a kick after a write's response, /api/cron/jobs every minute
src/jobs/housekeeping.ts     /api/cron/housekeeping hourly: the prunes, the files let go, deleted accounts' files
src/blobs/blob-release.ts    a file unnamed a day: its row deleted, its object removed by a job
src/blobs/deleted-account-blobs.ts the store's folders of accounts that are gone, emptied at the store's pace
src/fill/fill-run.ts         the fill job: a saved link's page read, its files kept, its reading written
src/fill/read-page.ts        a page fetched and read by @repo/page-reader into a result
src/fill/page-fetch.ts       the guarded read: each hop's address judged, redirects, caps, a deadline
src/fill/public-dispatcher.ts the Agent whose lookup refuses a name that resolves into private space
src/fill/fill-write.ts     a reading written to a file still waiting for it
src/fill/file-text-run.ts   the file-text job: a PDF's, picture's or recording's words, or a YouTube video's transcript, read after it lands, kept as its article
src/search/search-vector.ts  a file's tsvector literal, from search-query.ts's tokenizer
src/search/search-sql.ts     a search's two tiers, words and the literal, and each hit's passage
src/eve/eve-agent.ts       what eve asks of the app: the workspace tools as the turn, the record and limits hooks
src/agent/eve-admission.ts   who may reach an eve session: the app's token for that thread
src/agent/agent-sessions.ts  a thread over its eve sessions: send, stop, delete
src/agent/relay.ts           a thread's events, kept then live, as one stream
src/agent/agent-limits.ts    the day's allowance and dollar ceilings, from the agent_usage ledger
src/eve/agent-cron.ts      /api/cron/agent every 15 minutes: stranded turns, deleted threads, the ledger's month
src/agent/routines.ts        a person's routines: saved, paused, removed, and each one's last runs
src/agent/routine-runs.ts    /api/cron/routines every minute: a due routine sent as a thread of its own
src/background.ts            work after a response, inside its route's maxDuration
```

`apps/web` mounts the three handlers (under its `src/app`: `api/auth/[...all]/route.ts`,
`api/sign-up/route.ts`, `v1/rpc/[...rest]/route.ts`) and reads a page's session
through its `src/lib/auth-server.ts`.

## Seed

```bash
pnpm db:seed    # into the database POSTGRES_URL names (.env.database); no server needed, safe to run again
```

It makes `dev@inteligir.local` and the open invite `DEV-INVITE`; the account
signs in with a code `pnpm sign-in-code` prints, mailing nothing.

## Testing

`node --test`, with `@repo/db`'s database setup and two preloads of its own
(`@repo/contract/test-support/raw-imports.test-utils` reads a `?raw` import as its
text, as Turbopack's rule does; `suite-env.test-utils.ts` sets the suite's env: the
file store at a folder of the run's own, no gateway key, a signing secret): a suite that
reaches Postgres is a `dbSuite`, which runs on the server `TEST_POSTGRES_URL`
names, from `.env.database` once `pnpm db:start` has run
(`packages/db/README.md` § Testing). The account suites hand requests to the
route handlers themselves, each from an address of its own, with the limiter on
and mail in log mode, where a test mints a sign-in code itself (`auth/sign-in-code.ts`).

```bash
pnpm --filter @repo/service test
```

Every suite keeps its files in a folder of its own. The file store's contract
(`src/blobs/blob-store.contract.test.ts`) runs against private Vercel Blob as
well when the run is given the store's key, which reaches that suite alone:
under a root of the run's own, which it removes at the end, about 2,000 Blob
operations over a minute, a prefix past one page of 1,000 among them. CI is
never given it.

```bash
BLOB_READ_WRITE_TOKEN=<the store's key> pnpm --filter @repo/service test -- files/file-store.contract
```
