# 0039. Publishing is a secret link to a live file

Status: Accepted, 2026-12-19

## Context

A single-player workspace still needs to show a page to someone: a trip plan, a reading list, a
folder of notes. There are no other accounts, so sharing can't be permissions; it can only be a
page anyone with the address reads.

## Decision

- Publishing a file or folder gives it one random 128-bit link, `/p/<slug>`, kept in the
  `publication` table. Publishing again keeps the link; stopping deletes the row, so the old link
  reads as not found and a later publish makes a new one.
- The page reads the live file on each request: there is no copy to update or go stale. A
  published folder also publishes everything under it, at `/p/<slug>/<file id>`, and its
  attachments' files at `/p/<slug>/blobs/<sha>`. Anything outside the folder, deleted or attached
  to another file reads as not found, so a link inside a note never leaks a file that wasn't
  shared.
- The page is server-drawn HTML from the note's markdown, with no script of its own and no
  session. Blocks only the app can draw (views, buttons, synced blocks, a table of contents) are
  left out.
- Published pages send `noindex` and `no-referrer`, so the link doesn't reach search engines or
  other sites.
- Publish from the Info panel (a folder's from its folder note) on the web and Mac, or the More
  menu on iPhone. The agent and the connector use `publish_file`, `unpublish_file` and
  `read_publication`; the agent asks first, since a published page is on the open web.

## Consequences

- Anyone with the address can read it, and forwarding it can't be stopped short of Stop
  publishing.
- A page costs a database read per view: fine for one person's links, not for a viral page.
- No custom domains, themes or comments.
