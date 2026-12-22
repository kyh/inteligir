# 0030. Tests run on Node over logic

Status: Accepted, 2026-12-19

## Context

Component and end-to-end tests were slow and brittle compared with what they caught.

## Decision

- Tests use `node:test`, beside their module (`*.test.ts`), over substantial logic only.
- No component, DOM or end-to-end suites. The UI is verified by driving the app:
  `pnpm prove` runs named flows and keeps what they saw as evidence, never as a CI gate.
- Database suites run on real Postgres. The network is MSW. No sleeps or raised timeouts.

## Consequences

- `pnpm verify` is the gate; CI adds a smoke run against `next start`.
