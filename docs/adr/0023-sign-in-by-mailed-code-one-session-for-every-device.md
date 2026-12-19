# 0023. Sign-in by mailed code, one session for every device

Status: Accepted, 2026-12-19

## Context

Passwords add a reset flow and a credential to leak.

## Decision

- Sign-in is a six-digit code mailed by Better Auth's `emailOTP`. There is no password.
- Sign-up is invite-only.
- Every device (browser, Mac, iPhone, extension, command line) holds a Better Auth session. The
  extension rides the browser's cookie; the command line signs in by device code.
- `baseURL` is the deployment's own origin, never a request's `Host`.
- Rate limits count in Postgres. On Vercel the caller's address is `x-vercel-forwarded-for`.

## Consequences

- Devices list and end in Settings › Account.
