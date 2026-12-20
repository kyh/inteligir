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
- Two readers, not one a format: Raindrop's CSV, and "notes and files", which takes a zip or one
  `.md`, `.csv` or `.html` file. A lone file reads as a zip holding just it.
- A folder's note is `Folder/Folder.md` (our export, folder-note vaults) or `Folder.md` beside
  `Folder/` (page exports). It lands as the folder itself, before what the folder holds.
- Page exports end names with a 32-hex id; the reader drops it from paths and link targets.
- A CSV beside a folder of the same name (an exported database) gives those pages their
  properties by title, and the `Key: Value` lines the export repeats under each page's heading
  go. Any other CSV becomes a folder with a note for each row: first column the title, the rest
  properties. Values land as text and take their type from the workspace (ADR on properties).
- Links between exported pages stay as plain links: only `[[wiki links]]` and embeds resolve.

## Consequences

- Bookmarks, mymind, X, Instagram, Reddit and YouTube importers are deleted.
