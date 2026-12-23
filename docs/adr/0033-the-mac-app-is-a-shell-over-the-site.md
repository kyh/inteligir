# 0033. The Mac app is a shell over the site

Status: Accepted, 2026-12-19

## Context

A native Mac app would be a fourth client to keep in parity.

## Decision

- The Mac app is Electron showing the site's `/workspace`, pinned to the site's origin, with its own
  menu and updater.
- It releases from the owner's machine with `pnpm release`; agents run only `pnpm release --check`.

## Consequences

- Web features reach the Mac at once.
