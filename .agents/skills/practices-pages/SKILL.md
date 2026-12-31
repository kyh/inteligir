---
name: practices-pages
description: This repo's conventions for saving web pages, each with the upstream page it follows: the extension, Android's share menu, fetching strangers' addresses, reading HTML, images, X and TikTok. Use before changing apps/extension, /share, packages/page-reader, packages/service/src/pages or packages/service/src/connections.
---

# Page saving practices

Each entry is a convention, where it lives, and the upstream page it follows. Read the page before you build on an entry: the page wins. `AGENTS.md` → Rules that matter says how to add or change one.

## Reading a page

- One reader, on the server, turns HTML into the note. The extension sends the HTML it sees and interprets none of it, so a better reader needs no new extension. `packages/page-reader`, `packages/service/src/pages/web-page.ts` · [Defuddle](https://github.com/kepano/defuddle)
- Defuddle is pinned exactly: its output moves between patches, and the reader's tests pin it. `pnpm-workspace.yaml` · [Defuddle](https://github.com/kepano/defuddle)
- What a page wrote is escaped wherever Obsidian would run or load it: raw HTML, embeds, code blocks a plugin runs, templates. `packages/page-reader/src/note-article.ts` · [Obsidian Flavored Markdown](https://obsidian.md/help/obsidian-flavored-markdown)
- A page that can't be read is saved as its link, and a later save that brings the text fills that note. `packages/service/src/pages/saved-page.ts` · [Obsidian: properties](https://obsidian.md/help/properties), which say nothing of this: it rests on a bookmark being worth keeping even when its page is behind a sign-in

## Fetching

- An address a page or a person gives is fetched with undici's own `fetch` and an `Agent` whose lookup refuses private addresses, so the name that was checked is the one connected to. Each redirect is checked again. `packages/service/src/pages/page-fetch.ts`, `packages/service/src/pages/public-dispatcher.ts` · [OWASP: SSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html), [undici: Agent](https://undici.nodejs.org/#/docs/api/Agent)
- Images become WebP of at most 1600 pixels a side and 6 MB a page, because they are kept in the site's database, which holds 5 GB on Turso's free plan. Each is named by its content, so one on two pages is one file. `packages/service/src/pages/keep-images.ts` · [sharp: output](https://sharp.pixelplumbing.com/api-output/), [Turso: pricing](https://turso.tech/pricing)

## The extension

- It holds `activeTab` and asks for the person's site once that is named, never `<all_urls>`. `apps/extension/wxt.config.ts` · [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab), [optional permissions](https://developer.chrome.com/docs/extensions/reference/api/permissions)
- A save is stored before it is sent, because the browser may end the worker at any time. An alarm sends what is left. `apps/extension/src/lib/save-queue.ts` · [service worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle)
- WXT's auto-imports are off: Node runs the tests on these files as they are. `apps/extension/wxt.config.ts` · [WXT: auto-imports](https://wxt.dev/guide/essentials/config/auto-imports)

## Android

- The installed site is a share target. It takes the link with a GET, so opening it changes nothing, and saves on a press. `apps/web/src/app/manifest.ts`, `apps/web/src/app/(auth)/share/page.tsx` · [share_target](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/share_target), [Next.js: manifest](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest)

## X and TikTok

- X has no event for a bookmark, so an hourly run asks for them. It reads 20, and goes on only while it knows none of them, because X charges for each post a page answers. `packages/service/src/connections/sync-bookmarks.ts` · [X Activity API](https://docs.x.com/x-api/activity/introduction), [pricing: owned reads](https://docs.x.com/x-api/getting-started/pricing#owned-reads)
- A post's author comes from its public embed, not the API, where a user costs ten times a bookmark. The same embed reads a shared link to a post. `packages/service/src/pages/x-post.ts` · [oEmbed](https://docs.x.com/x-for-websites/oembed-api)
- Each person brings an X app of their own, as a confidential client with PKCE. X takes a refresh token once, so the next one is stored before anything else. `packages/service/src/connections/x-connection.ts` · [X: authorization code with PKCE](https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/authorization-code)
- A TikTok video is read from the data in its public page: its embed gives no caption. A page without that data counts as unread. `packages/page-reader/src/tiktok-video.ts` · [TikTok: embed videos](https://developers.tiktok.com/doc/embed-videos), which describes a caption that it didn't answer in December 2026
- Favorites come from the person's own data file, read in the browser, which sends the links alone. `apps/web/src/lib/tiktok-favorites.ts` · [TikTok: Data Portability API](https://developers.tiktok.com/products/data-portability-api), which covers Europe only
- Bookmarks found wait in the database and are saved a few at a time. One that fails is tried again on later runs, so a slow page holds up no other. `packages/service/src/connections/bookmark-queue.ts` · [Vercel Functions: duration](https://vercel.com/docs/functions/configuring-functions/duration)
- The schedule calls a public path that does nothing before a run is due, so a site needs no `CRON_SECRET`. A lease in the database keeps runs apart. `apps/web/vercel.json`, `packages/service/src/connections/connection-routes.ts` · [Vercel Schedules](https://vercel.com/docs/schedules/handle-runs), [concepts: duplicates](https://vercel.com/docs/schedules/concepts)
