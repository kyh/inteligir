# 0014. Live updates by Realtime change notices

Status: Accepted, landed in the rebuild, 2026-12-19

## Context

Devices learned what moved by holding open `workspace.heads`, which polled Postgres every second
for each open device. Vercel WebSockets are in public beta, but a connection is capped at a
function's duration, so the long-lived socket belongs on a managed service.

## Decision

- After a write commits, the server broadcasts a change notice over Supabase Realtime's REST
  endpoint with the secret key. The notice carries the new head only: never a row, never what
  moved.
- A device reads its channel from `workspace.live` and listens with the publishable key. On a
  notice past its own head, or on rejoining after a drop, it asks `workspace.changes` over our
  API as before.
- The channel is public and its name is the secret: `workspace:` plus an HMAC of the account id
  keyed by the auth secret. That replaces a Realtime token signed from the Better Auth session,
  because a notice leaks nothing but "something moved at head N", and a token would add a second
  signing path and RLS policies for that.
- The minute's ask and the ask on focus and reconnect stay as the fallback. Unset Realtime keys
  leave a deployment on that fallback alone.

## Consequences

- No database work per open device; one HTTP call per write.
- A lost notice costs at most a minute, never a write.
- Rotating `BETTER_AUTH_SECRET` renames every channel; devices pick up the new name on their next
  start.
- Writes that happen inside a larger transaction (expired-thread stamping during prunes) send no
  notice; devices catch them on the minute's ask.
