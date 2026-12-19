# 0029. Lint is strict, and why-comments are allowed

Status: Accepted, 2026-12-19

## Context

The landmines preset banned prose comments, pushing every reason into docs where it drifted.

## Decision

- Lint is oxlint with ultracite's presets and landmines, every rule at error, type-aware.
- `landmines-style/no-comments` is off: a short comment saying _why_ is welcome where code is
  tricky. Don't narrate _what_.
- No `any`, no non-null `!`, no type assertions. No annotated return types (`satisfies` or a typed
  variable instead).
- knip is a gate: every file reachable, every export used.

## Consequences

- Reasons can sit beside the code they explain.
