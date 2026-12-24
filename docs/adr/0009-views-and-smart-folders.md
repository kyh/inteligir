# 0009. Views and smart folders

Status: Accepted, 2026-12-19

## Context

Saved views and listing filters were separate features. A folder of files with properties needs
table, board and calendar views like any workspace.

## Decision

- A **view** is a saved look at a folder: table, board, list, gallery, calendar, timeline or chart,
  each with its own filter, sort, grouping and chosen columns.
- A folder can keep several views, shown as tabs after its plain Files tab. A view looks at the
  folder's own files, not its subfolders'.
- A view saved over every file instead of a folder is a **smart folder**, shown in the sidebar. Its
  filter does what a search did: title contains, kind is, site is, saved after.
- Views compute in shared TypeScript over the rows, the same on every surface
  (`@repo/contract/workspace/views`), and draw from one package on web, Mac and iPhone
  (`@repo/views`). The server only sends a view its rows (`views.rows`, up to
  10,000 files) and keeps the views beside the property definitions.
- `columns` lists the properties a view shows, in order. Null, a new view's, shows every property its
  files hold; an empty list shows only titles.
- A date rule names a day or one relative to today, read in the device's own time, so a smart
  folder like "saved this week" stays true without being saved again.

- A board with no grouping of its own sorts by the first select or status the workspace types.
  Dragging a card sets that property; the card carries the property's own editor too, so the
  keyboard can do the same.
- A filter rule with no value yet keeps every file, so a half-written rule never empties a view.
- **A note can show a view** as a linked-view block, `::view{id="…"}`. It draws with the same view
  code and the same actions as the view's own page, so edits in it change the files. The editor
  knows only the view's id: the app hands it a way to draw a view (`ViewEmbedProvider`) and the
  list a picker offers. On the iPhone the note page says which views it shows and the app reads
  them and hands their files back as props.

## Consequences

- Views replace the old saved views, listing filters and list settings: one concept. "New list" is
  gone; a list is a folder with a view.
- A view's edits save at once on the device and the server's answer settles them, like any other
  write, so dragging a column or toggling a property feels instant.
