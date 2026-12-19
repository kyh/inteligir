# 0028. Stock before custom

Status: Accepted, 2026-12-19

## Context

Custom code is ours forever.

## Decision

- Prefer a maintained library or the platform's documented practice over our own code: App Router,
  oRPC, drizzle, Better Auth, eve, TanStack Query, Plate, Yjs, Base UI, Vercel Cron and Blob,
  Supabase Realtime, SingleFile.
- The `practices-*` skills record which upstream guide each convention follows, with its link.

## Consequences

- A custom piece needs a reason, written in its ADR.
