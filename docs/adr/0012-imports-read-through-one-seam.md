# 0012. Imports read through one seam

Status: Accepted, 2026-12-19

## Context

Importers are easy to add and easy to accumulate. Each is code to keep working.

## Decision

- An import source is an id in `IMPORT_SOURCES` plus a reader in `READERS`: one file to add or
  delete.
- Kept: an Obsidian vault (markdown zip with frontmatter, attachments and `[[links]]`), Raindrop,
  Markdown, HTML and CSV, and the reference workspace's export zip.
- Imported tags land as a `Tags` property. Raindrop collections become folders.

## Consequences

- Bookmarks, mymind, X, Instagram, Reddit and YouTube importers are deleted.
