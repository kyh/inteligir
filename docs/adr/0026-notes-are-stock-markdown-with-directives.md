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
- A reminder is a date that carries a time, `:date[2026-12-20]{remind="09:00"}`, kept as wall-clock
  time so it rings at 9 wherever the person is. Saving a note copies its reminders onto the file's
  stored card, and one read lists them all. Devices deliver them: the iPhone schedules local
  notifications, so it rings with the app closed; the web and Mac show them while open. No push
  server, so a reminder only rings on a device that has synced since it was set.
- A button keeps its action as attributes on `::button{label="…"}` pointing at other notes: the
  blocks it adds or the template it starts a note from live in an ordinary note, so they edit,
  export and read like any other, and no hidden body travels inside the button.

## Consequences

- Agents read and edit markdown, never JSON blocks.
