# 0038. Properties fill themselves from a job

Status: Accepted, 2026-12-19

## Context

Auto-file wrote a summary into a file's description and moved new saves into a folder, from one
model call per save, by rules only the agent read. ADR 0018 folds it into properties the model
fills, so a summary is a column like any other and filing is a select plus an automation.

## Decision

- A text, select or multi-select property definition can carry `autofill`: a prompt saying what
  to write, and an optional folder whose files it fills (null for every file).
- A file that is made, or whose text a write replaces, asks an `autofill` job 20 seconds later
  (asked again, it waits again), only when some property fills itself. The job waits for a page
  still being read, then asks one model for every property the file takes and has no value for.
- A value lands only where the file still has none: a person's own value is never overwritten,
  and the fill's write changes no text, so it never asks another fill. A select or multi-select
  takes only options the property has.
- Fills run only while the account's agent is on, as the `fill` actor, so an agent's save and its
  fill undo together.
- The `auto-file` job, its summary-into-description write and its move are gone. Filing is a
  select that fills itself (Topic) and an automation that moves files by it (ADR 0037). The
  extension's folder suggestion at save time stays.
- Set it from a property's menu in a view's Properties (Fill automatically…), on the web, Mac and
  iPhone, or with `save_property`.

## Consequences

- A filled value doesn't follow later edits; clear it to have it filled again.
- One model call per file that settles with empty fill properties, however many there are.
