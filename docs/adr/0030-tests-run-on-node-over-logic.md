# 0030. Tests run on Node over logic

Status: Accepted, 2026-12-19

## Context

Component and end-to-end tests were slow and brittle compared with what they caught.

## Decision

- Tests use `node:test`, beside their module (`*.test.ts`), over substantial logic only.
- No component or DOM suites. The UI is verified by driving the app: `pnpm e2e` is the
  end-to-end tests, run by hand and never in CI (0041).
- Database suites run on real Postgres. The network is MSW. No sleeps or raised timeouts.

## Consequences

- `pnpm verify` is the gate; CI adds a smoke run against `next start`.
