# 0008. No database concept: properties are typed metadata on files

Status: Accepted, 2026-12-19

## Context

A "database" as a separate kind of thing is a second model beside folders. At one person's scale,
typing properties across the whole workspace is simpler.

## Decision

- **Properties** are metadata on any file, kept in its row and written as frontmatter on export.
- A property name has one type across the workspace (as `Status` is a select everywhere). Types:
  text, number, select, multi-select, status, date, checkbox, url, email, phone,
  files, relation, created and edited time, and AI autofill (ADR 0018).
- Select options belong to the property name, not to a folder.
- There is no database, only files, folders, properties and views (ADR 0009).
- The definitions live in one list per workspace beside the saved views. Every write types its
  values there, so no surface can store a value its name's type can't read.
- A name nothing defines yet takes its type from the first value written to it, the way a
  spreadsheet column does, so setting a value never needs a step before it. A later value is read
  as that type where a person would read it (`"3"` as 3, `"yes"` as checked, one option as a list
  of one) and refused otherwise.
- Changing a definition carries every file along in the same write: a rename moves the values, a
  new type converts them and clears the ones it can't read, a renamed option follows. A rename
  also carries every view and automation that names the property or its options, and a deletion
  takes the property out of every view. Undo puts the definitions back before the files, so old
  values land on the types they were written under.

## Consequences

- Lost: per-database select options. Rarely matters for one person.
- Imported tags become a workspace-wide `Tags` multi-select.
