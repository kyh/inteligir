# 0007. A file can own attachments

Status: Accepted, landing in the rebuild, 2026-12-19

## Context

A clip has a saved copy, a note has pasted images, a recording has a transcript. Listing each as its
own entry would show every clip twice.

## Decision

- A file can own **attachments**. They move, delete and export with their owner and never list on
  their own.
- Export writes `Trip plan.md` plus a `Trip plan/` folder holding its attachments.

## Consequences

- One rule covers clips, pasted images and generated text.
