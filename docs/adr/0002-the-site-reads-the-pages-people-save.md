# 0002. The site reads the pages people save

Status: Accepted, 2026-12-28

## Context

A bookmark is worth keeping as the page's text and images, because pages change and go away. Pages
come from a browser on a computer, a phone's Share menu, an agent, or a script. Only the browser on
a computer can see a page behind a sign-in. Obsidian Sync's Standard plan holds 1 GB, and pages
with their images as published averaged 0.7 MB over the eleven we measured.

## Decision

- One reader, on the site, turns HTML into the note (`@repo/page-reader`). The extension sends the
  page's HTML and interprets none of it, so a better reader needs no new extension. A link alone is
  fetched by the site.
- The site fetches the images too, shrinks them to WebP at most 1600 pixels a side, and keeps at most
  6 MB for a page. An image is named by its content, so one on two pages is one file.
- The note is plain Markdown with properties, and the images are files beside it. Nothing about it
  needs this server afterwards.
- A page that can't be read is saved as its link. A later save that brings the text fills that note.
- Sharing from a phone opens a page that asks before saving. Anyone can make a link to that page, and
  agents read what is saved.
- The extension may reach one site: its owner's, granted when they name it.

## Consequences

- A page behind a sign-in can be saved whole only from a computer's browser.
- Images that only a signed-in reader can load stay on the web, linked from the note.
- The layout of the page is not kept. A copy that keeps it averaged 1.8 MB over the pages we measured,
  and Obsidian doesn't open HTML.
