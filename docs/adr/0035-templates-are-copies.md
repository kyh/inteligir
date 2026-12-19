# 0035. Templates are copies

Status: Accepted, 2026-12-19

## Context

A template is a note or folder to start from: a meeting note, a trip folder with its checklist.
Template systems usually add a second kind of thing with its own variables and storage.

## Decision

- **Duplicate** copies a file with its body, properties and attachments, or a folder with
  everything in it, in one write (`files.duplicate`, tool `duplicate_file`). A saved link is not
  copied, since the workspace keeps one file per address.
- **A template is any file in the top-level folder named Templates.** New in the Add menu (web,
  Mac) and the workspace menu (iPhone) lists them; picking one duplicates it into the folder you
  are in and opens it. A button block can do the same from inside a note.
- No template variables. Dates and the like are typed after.

## Consequences

- Nothing new to store or sync: a template is a file like any other, so it edits, exports and
  imports as one.
- The folder name is a convention, the way note apps with a templates folder do it. Renaming the
  folder stops it offering templates.
