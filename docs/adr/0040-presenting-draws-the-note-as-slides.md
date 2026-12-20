# 0040. Presenting draws the note as slides

Status: Accepted, 2026-12-19

## Context

A note is often what someone talks through: a plan, a trip, a weekly review. Exporting it to a
slide app loses the live note; a separate slide kind would be a second editor to keep.

## Decision

- Present shows the open note full screen, a slide at a time. Each top-level heading 1 starts a
  slide and a divider ends one without showing; blocks before the first heading are the opening
  slide (`slidesOf`, `packages/editor/src/headless/slides.ts`).
- Slides draw with the note's own editor parts, read-only, half again as large, so every block
  looks as it does in the note. They are the blocks the note had when Present was pressed.
- Arrows, space and Page keys step; a tap on the left third goes back and elsewhere goes on;
  Escape leaves. The browser goes full screen where it can.
- Present is a button by the title on the web and Mac, and in the More menu on iPhone, for notes
  and folder notes. It changes nothing in the workspace, so it has no agent tool.

## Consequences

- No speaker notes, transitions or slide layouts: a note that needs them is a deck, not a note.
- On iPhone the slides cover the note but the app's own bar stays above them.
