# 0018. Three kinds of automation

Status: Accepted, landing in the rebuild, 2026-12-19

## Context

Auto-file, summaries, routines and rule-based actions overlapped.

## Decision

- **Automations**: deterministic triggers and actions (when a property changes, set another; a
  button that runs steps). They run inside the write ([0037](0037-automations-run-inside-the-write.md)).
- **AI autofill properties**: a property whose value the model fills from the file. Auto-file and
  summaries become these ([0038](0038-properties-fill-themselves-from-a-job.md)).
- **Routines**: a scheduled instruction the agent runs as its own conversation.

## Consequences

- No fourth mechanism. A new automation idea fits one of the three.
