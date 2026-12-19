# 0026. Notes are stock markdown with directives

Status: Accepted, 2026-12-19

## Context

Notes must export as plain markdown and round-trip through agents.

## Decision

- Bodies are Plate blocks. Markdown is read and written by Plate's markdown plugin plus one
  `remark-directive` rule per custom block.
- A read keeps every letter. A write keeps what the blocks mean, not byte-exact source.
- A file's properties are its frontmatter.
- A block that holds nothing but its own kind is a leaf directive on a line of its own (`::toc`,
  `::breadcrumb`). One whose name, label or attributes the dialect doesn't know stays its text.
- A synced block is a pointer, `::synced{block="…" file="…"}`, not a second copy of the content:
  the original block is the only one that edits, and the copy reads it live. So markdown export,
  the agent and other apps see one source of truth, and a copy of a copy points at the original.
- A button keeps its action as attributes on `::button{label="…"}` pointing at other notes: the
  blocks it adds or the template it starts a note from live in an ordinary note, so they edit,
  export and read like any other, and no hidden body travels inside the button.

## Consequences

- Agents read and edit markdown, never JSON blocks.
