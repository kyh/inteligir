# 0004. Every surface stays, and web, Mac and iPhone stay in sync

Status: Accepted, 2026-12-19

## Context

The owner uses the web app, the Mac app, the iPhone app, the browser extension, the command line and
assistants through the connector. Each has a job no other does.

## Decision

- All six surfaces stay.
- Web, Mac and iPhone are kept at feature parity: a feature ships on all three in the same commit.
- The extension is for capture only (save the page, a screenshot, a selection), like a web clipper.
- The command line and the connector are thin layers over the tool procedures (ADR 0016), so they
  gain every tool for free.

## Consequences

- The iPhone draws new views and blocks with web code inside Expo DOM components (ADR 0015).
- The Mac app is a shell over the site's `/workspace` (ADR 0033), so it gets web features at once.
