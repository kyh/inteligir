# @repo/extension — the browser's Save

The Chromium extension (Chrome, Arc, Brave, Edge, Vivaldi): a toolbar button
and a right-click Save that read the page you're on with `@repo/page-reader`,
save a picture, or take a screenshot of what shows, the whole page or an area
(Alt+Shift+S), after a card for its folder, tags and note you can turn off, and save
it to your library over `/v1`, under the browser's own sign-in to the
site, keeping a save the cloud did not answer until it lands and one the library
refused until you try it again or let it go (`@repo/client`'s waiting saves).
Its decisions are this app's [`AGENTS.md`](AGENTS.md).

## Layout

```
wxt.config.ts        the build: the manifest, the bundled packages' licences, the store zip's checks
src/manifest.ts      the MV3 manifest, one function of the build's flavor
src/entrypoints/     the service worker, the injected capture and area scripts, the popup and the welcome page
src/background/      the worker's half: whose sign-in it rides, the /v1 calls, the save queue, the menus
src/capture/         the capture's clone of the rendered page
```

The pages ask the worker, and the worker asks the cloud.

## Testing and the dev loop

`pnpm dev:extension` runs WXT's dev loop, `.output/chrome-mv3-dev`, which
saves to `pnpm dev:web`'s app (`docs/development.md` § Browser extension).
`wxt build` writes the dev build to `.output/chrome-mv3`; `pnpm package:extension`
(`--mode store`) writes the Web Store zip and the unpacked store build, which
ride www.inteligir.com's sign-in alone. `pnpm --filter @repo/extension test` runs
the worker's logic and the page capture on `node --test`, with WXT's fake
`browser` as the global, the bundle's resolve conditions, and linkedom as the
captured page's DOM. The pages' components have no suite. The worker takes its
build (`startWorker({ storeBuild })`), so no suite needs Vite's `import.meta.env`.
