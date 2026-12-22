# @repo/contract

ONE contract: `/v1`, the wire between every client and the cloud, as one oRPC
contract on `/v1/rpc` (`account.*` answered over Better Auth, `workspace.*` by the
account's workspace), the plain-HTTP routes it names, the build every
request names, the browser extension's identity, and the workspace model both
ends validate against. Its decisions are this package's
[`AGENTS.md`](AGENTS.md).

## Why it exists

`/v1` is a deployment answering installs that may be months stale, so every
client and the service compile against one spelling of it, and it breaks only
behind the client build floor (`docs/adr/0025-a-client-build-floor-gates-the-wire.md`). It
loads in the Mac's and the browser's page, on node and in React Native, so it
names no platform, no workspace and no markdown parser, and no client bundles
the service's code, `@repo/db`'s drizzle, MCP or OpenAPI (`oxlint.config.ts`).
Callers supply the clock, the random bytes and every fresh id.

## Layout

```
src/
  rpc/           every module that reaches oRPC: /v1's one wire, the account's and the workspace's
                 rows, every refusal it answers and its sentence, and what a failed call means
  account/       what the account's rows read and answer: the sign-in code's shape, its devices, its
                 deletion, sign-up
  workspace/       the model and its wire: the node set, a file's fields and ops, a body's save, a
                 folder's order, the listing, what moved, the agent's events, the workspace's rules
  files/         what a file is on every device: its kinds, a url's one key, a read page's facts
  knowledge/     what a markdown file is, the folder tree's paths
  extension/     the extension's key, id and origin
  test-support/  the fake workspace every client's suites drive, the cases it and the real one both
                 answer, the seeded generator, workspace files
  *.ts           the workspace's scopes, the client build, the origins, a few shared primitives
```

## Consumers

`packages/service` serves every row and decorates the workspace's as the
connector's tools; `packages/db` holds the workspace's columns to the model's
vocabularies; `packages/editor` reads and writes the model's blocks; the
workspace tab, the phone and the extension reach the workspace through `v1`, each
over the one `v1Client` (`rpc/call-outcome.ts`); and every app's suites
drive the fake workspace in `test-support/`.

## Testing

```bash
pnpm --filter @repo/contract test        # node --test, a 512MB heap; typecheck holds the sources to no platform
pnpm --filter @repo/contract typecheck
```

`/v1`'s rows and refusals run over a real `RPCHandler` and `RPCLink`
(`rpc/v1-contract.test.ts`), and the model's properties draw from the one seeded
generator (`test-support/seeded-random.test-utils.ts`). The fake workspace runs the cases in
`test-support/workspace-conformance.test-utils.ts`, which the service runs over the real one,
so a case added there holds both. A change to a row reaches every
client and the cloud at once: run the service's suites and every client's.
