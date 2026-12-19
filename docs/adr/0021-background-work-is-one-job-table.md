# 0021. Background work is one job table

Status: Accepted, 2026-12-19

## Context

Reading pages, extracting text, embedding and filing must not slow down a save.

## Decision

- A write that needs later work inserts a row in the `job` table in the same transaction.
- A drain leases one row at a time with `for update skip locked`. Writes from `/v1` kick a drain
  after the response; Vercel Cron drains every minute and runs hourly housekeeping.
- A save never calls a model inside its write.

## Consequences

- Saves are instant; fills arrive seconds later.
