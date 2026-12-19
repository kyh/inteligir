# 0010. Relations, formulas and rollups

Status: Accepted, 2026-12-19

## Context

Linking files and computing over them is core to a structured workspace. There is no database concept (ADR 0008), so these have to work on plain files and views.

## Decision

- A **relation** is a property type. Its value is a list of file ids. It is one-way: nothing is written on the files it points at. Its definition may name a folder, which only narrows the picker.
- **Formulas** and **rollups** are columns saved on a view (`view.computed`), not properties on files. A view field `{computed: name}` sorts, filters, groups and shows like a property.
- A rollup reads one property (or the title) of the files a relation points at and folds it with a fixed calculation: count, sum, average, earliest, percent checked and so on.
- Formulas are parsed with jsep and run by our own evaluator over tagged values and a fixed function table (`@repo/contract/workspace/formulas`). Never `eval`. Steps are capped so a formula can't hang a view.
- `views.rows` returns the related files beside the rows (at most 2,000) so rollups and relation chips need no further calls. Everything computes in shared TypeScript in `runView`, on server, web and iPhone alike.

## Consequences

- No stored computed values: they are computed where the view is drawn, so they never go stale.
- A formula that refers to itself, directly or through another column, or to a refused column, is empty rather than an error.
- A two-way relation needs both sides set by hand. Add mirroring only if it's missed.
- Computed columns exist only inside a view; the Info panel shows relations but not formulas.
