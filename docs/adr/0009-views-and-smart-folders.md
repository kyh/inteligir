# 0009. Views and smart folders

Status: Accepted, landing in the rebuild, 2026-12-19

## Context

Saved views and listing filters were separate features. A folder of files with properties needs
table, board and calendar views like any workspace.

## Decision

- A **view** is a saved look at a folder: table, board, list, gallery, calendar, timeline or chart,
  each with its own filter, sort, grouping and chosen columns.
- A folder can keep several views, shown as tabs above its contents.
- A view saved over a search instead of a folder is a **smart folder**, shown in the sidebar.
- Views compute in shared TypeScript over the rows, the same on every surface.

## Consequences

- Views replace the old saved views and filters: one concept.
