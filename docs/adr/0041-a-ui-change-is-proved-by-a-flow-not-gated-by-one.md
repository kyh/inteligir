# 0041. A UI change is proved by a flow, not gated by one

Status: Accepted, 2026-12-22

## Context

The UI is verified by driving the app (0030), which left nothing a reviewer could look at or run
again.

## Decision

- `pnpm prove <flow>` drives one feature, in Chromium or in the Mac app's own window, and leaves
  screenshots, the accessibility tree and a result under `.evidence/<flow>/`, gitignored. The pull
  request cites them.
- Flows run by hand, never in CI or `pnpm verify`: 0030's reasons against end-to-end suites stand.
- A run has accounts of its own, deleted with their rows however it ends, and takes only this
  machine's app and database.
- The browser agent is the developer's own, installed at user level; the repo vendors none.

## Consequences

- A flow can rot unnoticed until someone runs it. Whoever changes its screen fixes it.
- The extension and the iPhone have no flows, so their runtime goes unchecked here. The Mac app's
  flow runs its development shell: updates and packing go unchecked too.
