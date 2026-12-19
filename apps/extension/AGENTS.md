# apps/extension

The Chromium extension: capture only (`docs/adr/0034`, `0011`).

## Gotchas

- **It rides the browser's sign-in** to the site and has no sign-out of its own.
- **A build knows its site, and no page messages the extension.**
- **Permissions are `activeTab` and the site's host, never `<all_urls>`.**
- **It reads the page itself, over the DOM the person sees.**
- **A save is queued before its first call** (`@repo/client`'s save queue) and sent when it can be.
- **The pages' messages and the worker's answers are one map of schemas** (`messages.ts`).
- **The id comes from the committed key; the store zip strips it.**
- **WXT builds it.** Run `wxt prepare` (the `generate` task) before lint.
