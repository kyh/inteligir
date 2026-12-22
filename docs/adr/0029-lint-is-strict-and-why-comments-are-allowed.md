# 0029. Lint is strict, and why-comments are allowed

Status: Accepted, 2026-12-19

## Context

The landmines preset banned prose comments, pushing every reason into docs where it drifted.

## Decision

- Lint is oxlint with ultracite's presets and landmines, every rule at error, type-aware.
- `landmines-style/no-comments` is off: a short comment saying _why_ is welcome where code is
  tricky. Don't narrate _what_.
- No `any`, no non-null `!`, no type assertions.
- `landmines-types/no-explicit-return-types` is off (2026-12-22). Return types are inferred by
  default. Where stating one helps, as in a recursive function or a module's public answer, it goes
  after the parameters: `const f = (a: A): R => …`.
- `process.env` is read only in `env.ts` files, so a runtime's variables have one list and a blank
  one is always unset.
- A rule of our own that review keeps repeating becomes a lint rule in
  `scripts/lint/inteligir-plugin.ts`, not a sentence in `AGENTS.md`.
- knip is a gate: every file reachable, every export used.

## Consequences

- Reasons can sit beside the code they explain.
- A function states its type once. While the annotation was banned, functions that needed one wrote
  the whole type on the name and again on the parameters.
