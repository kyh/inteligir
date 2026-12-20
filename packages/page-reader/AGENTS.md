# packages/page-reader

Reads a web page into an article, over linkedom on every host.

## Gotchas

- **One reading of a page, and the editor's own rules read it into blocks.**
- **An article keeps 97% of its page's letters**, or falls back to the page's words as paragraphs.
- **An article is the readable part's first 192 KiB of markup**, cut between whole blocks.
