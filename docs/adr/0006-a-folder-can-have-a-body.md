# 0006. A folder can have a body

Status: Accepted, landing in the rebuild, 2026-12-19

## Context

Nesting pages inside pages is useful, but in an OS model only folders contain things.

## Decision

- A folder may have an optional markdown body, its **folder note**. Opening the folder shows the
  note on top and the folder's contents below.
- Export writes the body as `Folder/Folder.md`.

## Consequences

- Page-in-page nesting is a folder with a note, so files never need children.
