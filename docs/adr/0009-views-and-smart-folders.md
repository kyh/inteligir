# 0009. Views and smart folders

Status: Accepted, landing in the rebuild, 2026-12-19

## Context

Saved views and listing filters were separate features. A folder of files with properties needs
table, board and calendar views like any workspace.

## Decision

- A **view** is a saved look at a folder: table, board, list, gallery, calendar, timeline or chart,
  each with its own filter, sort, grouping and chosen columns.
- A folder can keep several views, shown as tabs above its contents.
- A view saved over every file instead of a folder is a **smart folder**, shown in the sidebar. Its
  filter does what a search did: title contains, kind is, saved after.
- Views compute in shared TypeScript over the rows, the same on every surface
  (`@repo/contract/workspace/views`). The server only sends a view its rows (`views.rows`, up to
  10,000 files) and keeps the views beside the property definitions.
- A date rule names a day or one relative to today, read in the device's own time, so a smart
  folder like "saved this week" stays true without being saved again.

## Consequences

- Views replace the old saved views and filters: one concept.
