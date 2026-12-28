# apps/extension

The browser extension: saves the page you're on to your own site.

- **Permissions are `activeTab` and, once the person names it, their own site. Never `<all_urls>`.**
- **It sends the page's HTML and reads none of it.** The site turns a page into a note.
- **A save is kept before it is sent** and leaves when the site has it. What the site may take later
  waits; what it refuses is left to the person on the options page.
- **Nothing typed into a page is sent** (`src/entrypoints/capture/drop-form-values.ts`).
