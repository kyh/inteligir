# 0003. Cut what isn't used, and delete it outright

Status: Accepted, 2026-12-19

## Context

The fastest way to reduce complexity is to remove features nobody uses. There are no users yet, so
nothing needs a migration or a compatibility shim.

## Decision

- A feature that the owner doesn't use, or that duplicates another, is deleted: code, schema,
  copy, tests and docs together.
- No back-compat readers, no data migrations, no feature flags. The schema moves by
  `drizzle-kit push` (ADR 0020).
- Cut in the December 2026 rebuild: bring-your-own model key, in-place PDF text editing, feeds,
  the inbox and snooze, read state, the highlights filter, six importers and tags.

## Consequences

- Each cut is one commit that can be reverted alone.
- The production schema push after a cut is the owner's.
- Strike the "no back-compat" rule before the first outside tester.
