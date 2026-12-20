# 0002. A single-player workspace with familiar behaviour

Status: Accepted, 2026-12-19

## Context

Inteligir is for one person. The goal is a full personal workspace (writing, saving, organizing,
querying) without team features. A well-known reference product already defines how such a
workspace should behave, which saves us designing every interaction.

## Decision

- Scope: every single-person workspace feature: all property types, every view type with per-view
  filter, sort and group, linked views, templates, backlinks and mentions, synced blocks, reminders,
  version history, buttons and automations, presentation mode and publish to web.
- Out of scope: comments, sharing, permissions, people, teamspaces, forms, mail, calendar apps,
  meeting notes, marketplaces and custom agents.
- Copy the reference's **behaviour** (slash menu, markdown shortcuts, keyboard shortcuts, block drag,
  `@` mentions, `[[` links, view interactions). Keep our own **look**: Fluid Functionalism, default
  size, blue accent, Untitled UI icons.
- Never name a reference product in product copy, the site or the repo's user-facing text.

## Consequences

- Behaviour questions are answered by "what does the reference do", not debated.
- Visual design stays ours and consistent across web, Mac and iPhone.
