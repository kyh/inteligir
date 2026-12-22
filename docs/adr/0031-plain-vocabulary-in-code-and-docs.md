# 0031. Plain vocabulary in code and docs

Status: Accepted, 2026-12-19

## Context

The code used house words (cell, landing, standing, attempt) that a newcomer has to learn.

## Decision

- Code, docs and product copy use the same plain words: workspace, folder, file, kind, property,
  view, smart folder, attachment, folder note.
- Standard engineering terms over house terms: a write, not a landing; a savepoint, not an attempt.
- The `items` table becomes `files`, `library-*` modules become `workspace-*`, and the byte-store
  module becomes `blobs`, so "file" means one thing.

## Consequences

- One mechanical rename commit for the model's words with the rebuild, and one for the house words
  after it (December 22). "Cell" now only means a table's or a canvas's.
