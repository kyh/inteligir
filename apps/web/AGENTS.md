# apps/web

The Next.js app: site, API routes, crons, the built-in agent and the workspace UI.

## Gotchas

- **Port 5174 in development and under `next start`.**
- **The app reaches Postgres only through `@repo/service`**; lint refuses `@repo/db` here.
- **`proxy.ts` owns the nonce CSP** for per-request documents; marketing pages use
  `next.config.ts`'s static policy. The nonce documents are one exact list in both places.
- **No config header reaches `/v1/blobs/`.**
- **A page asked for as markdown answers its markdown source**, negotiated in `proxy.ts`.
- **The built-in agent is eve's folder `agent/`**, mounted by `withEve` outermost in
  `next.config.ts`.
- **`/api/health` answers 200 only once the database does.**
