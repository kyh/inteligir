# 0010. Relations, formulas and rollups

Status: Accepted, landing in the rebuild, 2026-12-19

## Context

Linking records and computing over them is core to a structured workspace.

## Decision

- A **relation** is a property type whose value points at other files.
- **Formulas** and **rollups** are view columns computed from a file's properties and its relations.

## Consequences

- No stored computed values: they are computed where the view is drawn.
