# 0011. Clipping saves a url file that owns its copies

Status: Accepted, landing in the rebuild, 2026-12-19; article as an attachment, 2026-12-20

## Context

A saved page should keep a permanent copy (the page can change or vanish) plus a readable version,
the way bookmark managers that archive pages work.

## Decision

- A clip is one `url` file with an optional markdown body for notes.
- It owns a **full-page HTML copy** captured by the extension with SingleFile, on the page as the
  person saw it, signed-in state included.
- It also keeps the **article**, the readable text our page reader produces, for every save
  (extension, share sheet, agent, import), as an `md` attachment titled "Article": an ordinary
  note the person can read and edit apart from their own note on the link. A url file's article is
  its md attachment; reading the page again replaces that note's text (its versions keep the old).
- Search, meaning search and properties that fill themselves read an attachment's text as its
  owner's: a hit in the article shows the saved link, never the attachment alone.
- A save that reads a url which turns out to be a video, recording, picture or PDF keeps the text
  inside that file's own read section, as every file's extracted text is.
- The copy is an `html` attachment named `page.html`, titled "Saved page". It shows as a chip on
  the clip and opens in a sandboxed frame with scripts stripped. The live page is the link in the
  clip's header; sites refuse to be framed, so there is no live toggle.
- The extension captures the copy alongside its own reading, and keeps it only when the save made a
  new file and the copy fits the blob cap. A failed copy never fails the save.
- SingleFile is AGPL-3.0. The owner accepts AGPL for the extension, which carries its own licence
  file. The rest of the repo stays MIT.

## Consequences

- Only the extension captures full pages. Other saves get the article only.
