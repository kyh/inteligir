# 0025. A client build floor gates the wire

Status: Accepted, 2026-12-19

## Context

Native apps and the extension update on their own schedule.

## Decision

- Every install's request names its build. `/v1` refuses builds below `MIN_CLIENT_BUILD` with 426.
- Clients ignore fields they don't know. Requests are strict.

## Consequences

- With no users, breaking the wire is fine behind a raised floor.
