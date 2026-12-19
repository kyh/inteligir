# 0001. Record decisions as ADRs

Status: Accepted, 2026-12-19

## Context

Decisions used to live as about 480 bullets across 15 `AGENTS.md` files. Most of them described what
the code already does, so they drifted from it, and agents read all of them before every change.

## Decision

- A decision that someone could reasonably make differently gets an ADR in `docs/adr/`, numbered
  `NNNN-title.md`, with Context, Decision and Consequences in plain English.
- `AGENTS.md` files keep only a map, the commands and the hard rules an agent must not break.
- Code explains itself with short why-comments where it is tricky (see ADR 0029).
- A superseded ADR stays, marked `Superseded by NNNN`.

## Consequences

- Fewer, longer-lived documents. The code is the record of _what_; ADRs are the record of _why_.
- Adding a decision means adding an ADR in the same commit as the code.
