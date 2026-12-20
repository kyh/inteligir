# 0022. File bytes live in Vercel Blob, addressed by hash

Status: Accepted, 2026-12-19

## Context

Files are large and immutable once written.

## Decision

- A file's bytes go from the device straight to the store, between `files.reserve` and
  `files.settle`, named by SHA-256.
- The store is a port: Vercel Blob in production, a local folder in development and tests.
- A file is released a day after nothing names it.

## Consequences

- Function bodies stay under Vercel's 4.5 MB limit.
