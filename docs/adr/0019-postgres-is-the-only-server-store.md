# 0019. Postgres is the only server store

Status: Accepted, 2026-12-19

## Context

One person's workspace fits in Postgres comfortably, and every extra store is another thing to run.

## Decision

- Postgres on Supabase holds accounts, files' metadata and bodies, search, jobs, rate limits and the
  agent's ledger. Bytes live in Vercel Blob (ADR 0022).
- Every workspace table keys on `account_id` first.
- Each account's writes are one transaction holding that account's lock row, so one account's
  writes land in order and no other account waits. Work that calls the network runs after commit.

## Consequences

- A Yjs merge (ADR 0013) doesn't need the lock to be correct, but takes it all the same: it writes
  the note's blocks, card and search rows in the one change.
