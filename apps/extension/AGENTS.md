# apps/extension

The Chromium extension: saving only.

## Gotchas

- **Permissions are `activeTab` and, once the person names it, their own site. Never `<all_urls>`.**
- **It sends the page's HTML and reads none of it.** The site turns a page into a note, so a better
  reader needs no new extension.
- **A save is kept before its first call** and leaves when the site has it. Anything the site may
  take later waits; what it refuses is left to the person on the options page.
- **Nothing typed into a page is sent** (`src/capture/drop-form-values.ts`).
- **The id comes from the committed key; the store zip strips it.**
- **WXT builds it.** Run `wxt prepare` (the `generate` task) before lint.
