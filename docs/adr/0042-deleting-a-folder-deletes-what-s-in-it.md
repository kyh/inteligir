# 0042. Deleting a folder deletes what's in it

Status: Accepted, 2026-12-22

## Context

Deleting a folder deleted the folders under it but left its files behind, in no folder. A computer's
folders don't work like that (ADR 0002, ADR 0005), and the files lost the place they had.

## Decision

- Deleting a folder moves everything in it to Deleted, in one write.
- Restoring a folder brings back what that write deleted. A file deleted earlier stays in Deleted.
- Deleting a folder forever takes the same files.
- What went together is told by `deleted_at`: one write stamps one time on all of it, so no column
  or table records the group.
- Deleted lists every file on its own, so one file can come back without its folder. It shows at the
  top until the folder is back too.
- In Deleted, a folder takes its files however it was picked: from its menu, in a selection, or in a
  list narrowed to folders. A file left out of a select-all stays in Deleted.

## Consequences

- One rule, `withContents`, widens a delete, a restore, a purge and a folder's copy.
- To keep what a folder holds, a person or the agent moves it out first.
