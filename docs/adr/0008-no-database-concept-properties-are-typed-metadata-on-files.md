# 0008. No database concept: properties are typed metadata on files

Status: Accepted, landing in the rebuild, 2026-12-19

## Context

A "database" as a separate kind of thing is a second model beside folders. At one person's scale,
typing properties across the whole workspace is simpler.

## Decision

- **Properties** are metadata on any file, stored as its frontmatter.
- A property name has one type across the workspace (as `Status` is a select everywhere). Types:
  text, number, select, multi-select, status, date, checkbox, url, email, phone,
  files, relation, created and edited time, and AI autofill (ADR 0018).
- Select options belong to the property name, not to a folder.
- There is no database, only files, folders, properties and views (ADR 0009).

## Consequences

- Lost: per-database select options. Rarely matters for one person.
- Imported tags become a workspace-wide `Tags` multi-select.
