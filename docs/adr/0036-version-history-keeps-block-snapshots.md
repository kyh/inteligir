# 0036. Version history keeps block snapshots

Status: Accepted, 2026-12-19

## Context

Notes need a history to go back to. Bodies are Yjs documents (ADR 0013), and Yjs can keep
snapshots, but those need garbage collection off and the whole update history kept, and a
snapshot only reads back through Yjs. Every reader on the server works from the body's blocks.

## Decision

- `file_version` keeps a body's blocks as it stood before a write replaced it, at most once
  every ten minutes of editing (by the file's last change), and the newest 100 a file.
- Restoring writes those blocks back like any body write: they are laid onto the Yjs document,
  so devices merge them as they would an agent's edit. What stood before is kept as a version
  first, whatever the gap.
- `files.versions`, `files.version` and `files.restoreVersion`, tools `list_versions` and
  `restore_version`. The web Info panel and the iPhone's More menu list them.

## Consequences

- History costs one more select on each body write, and at most one row every ten minutes.
- A version is the text and blocks, not properties or title.
- Versions go with their file when it is deleted forever.
