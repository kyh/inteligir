# 0037. Automations run inside the write

Status: Accepted, 2026-12-19

## Context

Automations change a file when one of its properties changes: set other properties, or move it
to a folder. The plan had them run later from the job table. But they are deterministic, need no
network, and touch only the file that changed, so a job would add a queue hop, a moment where the
board shows the old state, and a second change for undo to find.

## Decision

- An automation is a rule in `workspace_state.automations`: name, an optional folder whose files
  it watches, a trigger (`when` a property gets a new value, or a given value; a list property
  fires when it holds that value), then properties to set or clear and a folder to move to, and
  `paused`.
- `writeFile` runs the account's rules right after a change lands, in the same transaction, on the
  file it changed. Every rule that fires applies in order, and the result lands as one more
  write. That write is marked `automated`, as is everything undo puts back, so nothing it writes
  fires a rule again: two rules can't chase each other. Renaming, retyping or deleting a property
  rewrites files the same way, since nobody changed what a file says.
- New files and deleted files, attachments and changes with no property change never fire. A
  rule's move to a folder that's gone is skipped; its sets still apply.
- Deleting a property takes it out of every rule's sets, or the next write would bring it back.
  A rule that waits on it, or has nothing left to do, is deleted with it.
- `automations.list/save/remove`, tools `list_automations`, `save_automation`,
  `delete_automation`. Settings › Automations on the web and Mac; Automations in the workspace
  menu on iPhone. Saving the rules is undoable like views and properties.

## Consequences

- An agent's or a person's change and what automations did with it are one undo.
- Every property write reads the rules once; with none saved that's the only cost.
- Rules that need the network or a model (summaries, filing by meaning) are not automations; they
  are AI properties, which run from jobs.
