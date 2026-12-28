---
name: practices-pages
description: This repo's conventions for saving web pages, each with the upstream page it follows: the extension, Android's share menu, fetching strangers' addresses, reading HTML, images. Use before changing apps/extension, /share, packages/page-reader or packages/service/src/pages.
---

# Page saving practices

Each entry is a convention, where it lives, and the upstream page it follows. Read the page before you build on an entry: the page wins. `AGENTS.md` → Rules that matter says how to add or change one.

## Reading a page

- One reader, on the server, turns HTML into the note. The extension sends the HTML it sees and interprets none of it, so a better reader needs no new extension. `packages/page-reader`, `packages/service/src/pages/web-page.ts` · [Defuddle](https://github.com/kepano/defuddle)
- Defuddle is pinned exactly: its output moves between patches, and the reader's tests pin it. `pnpm-workspace.yaml` · [Defuddle](https://github.com/kepano/defuddle)
- What a page wrote is escaped wherever Obsidian would run or load it: raw HTML, embeds, code blocks a plugin runs, templates. `packages/page-reader/src/note-article.ts` · [Obsidian Flavored Markdown](https://obsidian.md/help/obsidian-flavored-markdown)
- A page that can't be read is saved as its link, and a later save that brings the text fills that note. `packages/vault-engine/src/save/saved-page.ts` · [Obsidian: properties](https://obsidian.md/help/properties), which say nothing of this: it rests on a bookmark being worth keeping even when its page is behind a sign-in

## Fetching

- An address a page or a person gives is fetched with undici's own `fetch` and an `Agent` whose lookup refuses private addresses, so the name that was checked is the one connected to. Each redirect is checked again. `packages/service/src/pages/page-fetch.ts`, `packages/service/src/pages/public-dispatcher.ts` · [OWASP: SSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html), [undici: Agent](https://undici.nodejs.org/#/docs/api/Agent)
- Images become WebP of at most 1600 pixels a side and 6 MB a page, because Obsidian Sync's smaller plan holds 1 GB. Each is named by its content, so one on two pages is one file. `packages/service/src/pages/keep-images.ts` · [sharp: output](https://sharp.pixelplumbing.com/api-output/), [Obsidian Sync plans](https://obsidian.md/help/sync/plans)

## The extension

- It holds `activeTab` and asks for its owner's site once that is named, never `<all_urls>`. `apps/extension/wxt.config.ts` · [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab), [optional permissions](https://developer.chrome.com/docs/extensions/reference/api/permissions)
- A save is stored before it is sent, because the browser may end the worker at any time. An alarm sends what is left. `apps/extension/src/lib/save-queue.ts` · [service worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle)
- WXT's auto-imports are off: Node runs the tests on these files as they are. `apps/extension/wxt.config.ts` · [WXT: auto-imports](https://wxt.dev/guide/essentials/config/auto-imports)

## Android

- The installed site is a share target. It takes the link with a GET, so opening it changes nothing, and saves on a press. `apps/web/src/app/manifest.ts`, `apps/web/src/app/(auth)/share/page.tsx` · [share_target](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/share_target), [Next.js: manifest](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest)
