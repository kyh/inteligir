# 0032. The rebuild ships as one pull request

Status: Superseded, 2026-12-20: the rebuild merged, and small commits to main resumed

## Context

The usual rule is small commits straight to main. The December 2026 rebuild touches every layer.

## Decision

- The rebuild is one PR on `claude/project-thread-yas02g`, with one commit per feature so each can
  be reverted alone.
- Every commit passes the gates before the next starts.

## Consequences

- After merge, small commits to main resume and this ADR is superseded.
