# 0034. The extension captures with the browser's own sign-in

Status: Accepted, 2026-12-19

## Context

The extension saves pages; it shouldn't have its own credentials.

## Decision

- The extension rides the browser's sign-in to the site. It has no sign-out of its own.
- It asks for `activeTab` and the site's host only, never `<all_urls>`.
- It reads the page itself, over the DOM the person sees, and captures full pages with SingleFile
  (ADR 0011).
- Saves queue on the device until they land.

## Consequences

- Signing out on the site signs the extension out.
