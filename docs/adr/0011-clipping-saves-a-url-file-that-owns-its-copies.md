# 0011. Clipping saves a url file that owns its copies

Status: Accepted, landing in the rebuild, 2026-12-19

## Context

A saved page should keep a permanent copy (the page can change or vanish) plus a readable version,
the way bookmark managers that archive pages work.

## Decision

- A clip is one `url` file with an optional markdown body for notes.
- It owns a **full-page HTML copy** captured by the extension with SingleFile, on the page as the
  person saw it, signed-in state included.
- It also keeps the **article**, the readable text our page reader produces, for every save
  (extension, share sheet, agent, import). The article stays the url file's own read section rather
  than a separate attachment, because attachments are left out of search and the article is what
  search and the agent read.
- The copy is an `html` attachment named `page.html`, titled "Saved page". It shows as a chip on
  the clip and opens in a sandboxed frame with scripts stripped. The live page is the link in the
  clip's header; sites refuse to be framed, so there is no live toggle.
- The extension captures the copy alongside its own reading, and keeps it only when the save made a
  new file and the copy fits the blob cap. A failed copy never fails the save.
- SingleFile is AGPL-3.0. The owner accepts AGPL for the extension, which carries its own licence
  file. The rest of the repo stays MIT.

## Consequences

- Only the extension captures full pages. Other saves get the article only.
