# 0005. Files and folders, where kind works like an extension

Status: Accepted, landing in the rebuild, 2026-12-19

## Context

A model where "everything is a page" proved unintuitive. People already understand an operating
system's folders and files, where a file's extension says what it is.

## Decision

- The workspace is a tree of **folders** and **files**.
- Every file has a **kind**, set at creation and never changed: `folder`, `md`, `url`, `html`,
  `pdf`, `image`, `audio`, `video`, `file` (anything else).
- Extensions are hidden in titles, as macOS does by default. Kind shows as an icon and a type label.
- Export writes real filenames: `Trip plan.md`, `scan.pdf`.
- Folders hold folders and files. Files never contain files (attachments are different, ADR 0007).

## Consequences

- The per-kind containment table and the separate link, video-link and list kinds go away.
- The database table for entries is `files`, with a `kind` column (ADR 0031).
