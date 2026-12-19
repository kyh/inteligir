# 0011. Clipping saves a url file that owns its copies

Status: Accepted, landing in the rebuild, 2026-12-19

## Context

A saved page should keep a permanent copy (the page can change or vanish) plus a readable version,
the way bookmark managers that archive pages work.

## Decision

- A clip is one `url` file with an optional markdown body for notes.
- It owns a **full-page HTML copy** captured by the extension with SingleFile, on the page as the
  person saw it, signed-in state included.
- It also owns an **article** attachment, the readable text our page reader produces, for every
  save (extension, share sheet, agent, import).
- Opening a clip shows the saved copy with a "Live page" toggle. The copy renders in a sandboxed
  frame with scripts stripped.
- SingleFile is AGPL-3.0. The owner accepts AGPL for the extension, which carries its own licence
  file. The rest of the repo stays MIT.

## Consequences

- Only the extension captures full pages. Other saves get the article only.
