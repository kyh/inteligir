# 0014. Live updates by Realtime change notices

Status: Accepted, landing in the rebuild, 2026-12-19

## Context

Devices learned what moved by polling `library.changes` every second.

## Decision

- Supabase Realtime pushes small change notices (what moved, not the data). Devices then read the
  data and Yjs updates over our own API.
- A Realtime token is signed from the Better Auth session.
- Polling is removed.

## Consequences

- Vercel WebSockets are in public beta but connections are capped at a function's duration, so a
  managed Realtime service carries the long-lived socket.
